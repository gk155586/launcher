import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  recordAuditLog,
  savePrivateFile,
} from "@/lib/security";
import { fetchExpertsForDirectory, toMatchExpertInput } from "@/lib/experts-query";
import { rankExpertsForProblem } from "@/lib/matching";
import { emitRealtimeEvent } from "@/lib/realtime";

const problemSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(160),
  description: z.string().trim().min(20, "Please describe the problem in detail (at least 20 characters)").max(5000),
  clarifiedSummary: z.string().trim().max(1000).optional().nullable(),
  aiSolution: z.string().trim().max(4000).optional().nullable(),
  categoryId: z.string().min(1, "Please select an industry category"),
  subcategoryId: z.string().optional().nullable(),
  requiredSkills: z.array(z.string().trim().min(1)).max(12).default([]),
  locationCity: z.string().trim().default("Nanded"),
  locality: z.string().trim().max(80).optional().nullable(),
  modePreference: z.enum(["ONLINE", "IN_PERSON", "HYBRID"]).default("HYBRID"),
  budgetMin: z.coerce.number().int().min(0).max(5000000).optional().nullable(),
  budgetMax: z.coerce.number().int().min(0).max(5000000).optional().nullable(),
  timeline: z.string().trim().max(120).optional().nullable(),
  urgency: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  confidentiality: z.enum(["PUBLIC", "PRIVATE"]).default("PRIVATE"),
  needsCoordinatorHelp: z.boolean().default(false),
  invitedExpertIds: z.array(z.string()).max(6).default([]),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`problem:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions in a short time. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const user = await requireUser();
    const contentType = req.headers.get("content-type") || "";

    let payload: Record<string, unknown> = {};
    const uploadedFiles: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const rawSkills = fd.get("requiredSkills");
      const rawInvites = fd.get("invitedExpertIds");

      payload = {
        title: String(fd.get("title") || ""),
        description: String(fd.get("description") || ""),
        clarifiedSummary: fd.get("clarifiedSummary") ? String(fd.get("clarifiedSummary")) : null,
        aiSolution: fd.get("aiSolution") ? String(fd.get("aiSolution")) : null,
        categoryId: String(fd.get("categoryId") || ""),
        subcategoryId: fd.get("subcategoryId") ? String(fd.get("subcategoryId")) : null,
        requiredSkills: rawSkills ? JSON.parse(String(rawSkills)) : [],
        locationCity: String(fd.get("locationCity") || "Nanded"),
        locality: fd.get("locality") ? String(fd.get("locality")) : null,
        modePreference: String(fd.get("modePreference") || "HYBRID"),
        budgetMin: fd.get("budgetMin") ? Number(fd.get("budgetMin")) : null,
        budgetMax: fd.get("budgetMax") ? Number(fd.get("budgetMax")) : null,
        timeline: fd.get("timeline") ? String(fd.get("timeline")) : null,
        urgency: String(fd.get("urgency") || "MEDIUM"),
        confidentiality: String(fd.get("confidentiality") || "PRIVATE"),
        needsCoordinatorHelp: fd.get("needsCoordinatorHelp") === "true",
        invitedExpertIds: rawInvites ? JSON.parse(String(rawInvites)) : [],
      };

      for (const entry of fd.getAll("files")) {
        if (entry instanceof File && entry.size > 0) {
          uploadedFiles.push(entry);
        }
      }
    } else {
      payload = await req.json();
    }

    const parsed = problemSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid problem details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const category = await prisma.category.findUnique({
      where: { id: d.categoryId },
      select: { id: true, name: true },
    });
    if (!category) {
      return NextResponse.json({ error: "Selected category not found." }, { status: 400 });
    }

    const subcategory = d.subcategoryId
      ? await prisma.subcategory.findUnique({
          where: { id: d.subcategoryId },
          select: { id: true, name: true },
        })
      : null;

    const storedAttachments: Awaited<ReturnType<typeof savePrivateFile>>[] = [];
    for (const file of uploadedFiles.slice(0, 5)) {
      storedAttachments.push(await savePrivateFile(file, "problem"));
    }

    const problem = await prisma.$transaction(async (tx) => {
      const created = await tx.problem.create({
        data: {
          userId: user.id,
          title: d.title,
          description: d.description,
          clarifiedSummary: d.clarifiedSummary || null,
          aiSolution: d.aiSolution || null,
          categoryId: d.categoryId,
          subcategoryId: subcategory?.id ?? null,
          requiredSkillsJson: JSON.stringify(d.requiredSkills),
          locationCity: d.locationCity || "Nanded",
          locality: d.locality || null,
          modePreference: d.modePreference,
          budgetMin: d.budgetMin ?? null,
          budgetMax: d.budgetMax ?? null,
          timeline: d.timeline || null,
          urgency: d.urgency,
          confidentiality: d.confidentiality,
          needsCoordinatorHelp: d.needsCoordinatorHelp,
          status: d.invitedExpertIds.length > 0 ? "MATCHED" : "OPEN",
        },
      });

      for (const att of storedAttachments) {
        await tx.attachment.create({
          data: {
            problemId: created.id,
            uploadedById: user.id,
            originalName: att.originalName,
            storedKey: att.storedKey,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
          },
        });
      }

      for (const expertId of d.invitedExpertIds) {
        await tx.problemInvite.create({
          data: {
            problemId: created.id,
            expertId,
            status: "INVITED",
          },
        });
      }

      return created;
    });

    const directoryExperts = await fetchExpertsForDirectory({ verifiedOnly: false });
    const ranked = rankExpertsForProblem(
      {
        title: d.title,
        description: d.description,
        categoryId: category.id,
        categoryName: category.name,
        subcategoryId: subcategory?.id ?? null,
        subcategoryName: subcategory?.name ?? null,
        requiredSkills: d.requiredSkills,
        locationCity: d.locationCity,
        locality: d.locality || null,
        modePreference: d.modePreference,
      },
      directoryExperts.map(toMatchExpertInput)
    );

    const notifyExpertUserIds = new Set<string>();
    for (const invId of d.invitedExpertIds) {
      const found = directoryExperts.find((e) => e.id === invId);
      if (found) notifyExpertUserIds.add(found.userId);
    }

    if (d.urgency === "URGENT" || d.urgency === "HIGH") {
      for (const item of ranked.slice(0, 3)) {
        if (item.match.totalScore >= 50) {
          notifyExpertUserIds.add(item.expert.userId);
        }
      }
    }

    for (const targetUserId of notifyExpertUserIds) {
      if (targetUserId === user.id) continue;
      await prisma.notification.create({
        data: {
          userId: targetUserId,
          title:
            d.urgency === "URGENT"
              ? `Urgent ${category.name} problem in ${d.locality || "Nanded"}`
              : `New ${category.name} request matches your profile`,
          body: d.title,
          link: `/problems/${problem.id}`,
          type: d.urgency === "URGENT" ? "URGENT" : "MATCH",
        },
      });
    }

    if (d.needsCoordinatorHelp || d.urgency === "URGENT") {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN", isActive: true },
        select: { id: true },
      });
      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            title: d.needsCoordinatorHelp
              ? "Coordinator clarification requested"
              : "Urgent Nanded request submitted",
            body: `${d.title} (${category.name})`,
            link: `/problems/${problem.id}`,
            type: "URGENT",
          },
        });
      }
    }

    await recordAuditLog({
      actorId: user.id,
      action: "PROBLEM_CREATED",
      entityType: "Problem",
      entityId: problem.id,
      metadata: {
        categoryId: d.categoryId,
        urgency: d.urgency,
        confidentiality: d.confidentiality,
        attachmentCount: storedAttachments.length,
      },
      ipAddress: ip,
    });

    emitRealtimeEvent("PROBLEM_CREATED", problem.id);

    return NextResponse.json(
      {
        problem,
        topMatches: ranked.slice(0, 5).map((r) => ({
          expertId: r.expert.id,
          name: r.expert.name,
          score: r.match.totalScore,
          reasons: r.match.reasons,
        })),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Unable to submit problem.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
