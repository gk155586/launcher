import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const proposalSchema = z.object({
  proposedFee: z.coerce.number().int().min(0).max(2000000).default(0),
  estimatedTimeline: z.string().trim().min(2).max(120),
  message: z.string().trim().min(15, "Provide a clear approach note (at least 15 chars)").max(2500),
  deliverables: z.string().trim().max(1000).optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const problem = await prisma.problem.findUnique({ where: { id } });

    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    const isOwnerOrAdmin = problem.userId === user.id || user.role === "ADMIN";
    const proposals = await prisma.proposal.findMany({
      where: {
        problemId: id,
        ...(isOwnerOrAdmin ? {} : { expertId: user.expertProfileId ?? "none" }),
      },
      orderBy: { createdAt: "desc" },
      include: {
        expert: {
          include: {
            user: { select: { name: true, locality: true } },
          },
        },
      },
    });

    return NextResponse.json({ proposals });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to load proposals." }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser(["EXPERT", "ADMIN"]);
    const { id } = await context.params;

    if (!user.expertProfileId) {
      return NextResponse.json(
        { error: "Complete your expert profile before submitting a proposal." },
        { status: 400 }
      );
    }

    const expert = await prisma.expertProfile.findUnique({
      where: { id: user.expertProfileId },
      select: { id: true, verificationStatus: true },
    });

    if (!expert || expert.verificationStatus === "REJECTED") {
      return NextResponse.json(
        { error: "Your expert profile is not eligible to submit proposals." },
        { status: 403 }
      );
    }

    const problem = await prisma.problem.findUnique({ where: { id } });
    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    if (problem.userId === user.id) {
      return NextResponse.json(
        { error: "You cannot submit a proposal on your own problem." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = proposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid proposal." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const proposal = await prisma.proposal.upsert({
      where: {
        problemId_expertId: {
          problemId: id,
          expertId: expert.id,
        },
      },
      create: {
        problemId: id,
        expertId: expert.id,
        proposedFee: d.proposedFee,
        estimatedTimeline: d.estimatedTimeline,
        message: d.message,
        deliverables: d.deliverables || null,
        status: "PENDING",
      },
      update: {
        proposedFee: d.proposedFee,
        estimatedTimeline: d.estimatedTimeline,
        message: d.message,
        deliverables: d.deliverables || null,
        status: "PENDING",
      },
    });

    await prisma.problemInvite.updateMany({
      where: { problemId: id, expertId: expert.id },
      data: { status: "RESPONDED" },
    });

    if (problem.status === "OPEN") {
      await prisma.problem.update({
        where: { id },
        data: { status: "MATCHED" },
      });
    }

    await prisma.notification.create({
      data: {
        userId: problem.userId,
        title: `New response from ${user.name}`,
        body: `Timeline: ${d.estimatedTimeline} for "${problem.title}"`,
        link: `/problems/${id}`,
        type: "PROPOSAL",
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "PROPOSAL_SUBMITTED",
      entityType: "Proposal",
      entityId: proposal.id,
      metadata: { problemId: id, proposedFee: d.proposedFee },
    });

    emitRealtimeEvent("PROPOSAL_CREATED", id);

    return NextResponse.json({ proposal }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Proposal POST error:", err);
    return NextResponse.json({ error: "Unable to submit proposal." }, { status: 500 });
  }
}
