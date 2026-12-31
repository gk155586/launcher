import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const verificationSchema = z.object({
  verificationStatus: z.enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED"]),
  verificationScope: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  isFeatured: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireUser(["ADMIN"]);
    const { id } = await context.params;
    const expert = await prisma.expertProfile.findUnique({ where: { id } });

    if (!expert) {
      return NextResponse.json({ error: "Expert profile not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = verificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid verification payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.verificationStatus === "VERIFIED" && !d.verificationScope?.trim()) {
      return NextResponse.json(
        {
          error:
            "Specify exactly what credentials were verified (e.g. 'Identity & CA Membership Checked').",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.expertProfile.update({
        where: { id },
        data: {
          verificationStatus: d.verificationStatus,
          verificationScope:
            d.verificationStatus === "VERIFIED"
              ? d.verificationScope?.trim() || expert.verificationScope
              : d.verificationScope ?? expert.verificationScope,
          verifiedAt: d.verificationStatus === "VERIFIED" ? new Date() : expert.verifiedAt,
          verificationNotes: d.notes ?? expert.verificationNotes,
          ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
        },
      });

      await tx.verificationCheck.create({
        data: {
          expertId: id,
          reviewerId: admin.id,
          fromStatus: expert.verificationStatus,
          toStatus: d.verificationStatus,
          scopeStatement: d.verificationScope || null,
          notes: d.notes || null,
        },
      });

      if (d.verificationStatus === "VERIFIED") {
        await tx.verificationDocument.updateMany({
          where: { expertId: id, status: "PENDING" },
          data: { status: "APPROVED", reviewedAt: new Date() },
        });
      }

      return profile;
    });

    await prisma.notification.create({
      data: {
        userId: expert.userId,
        title: `Verification status: ${d.verificationStatus}`,
        body:
          d.verificationStatus === "VERIFIED"
            ? `Verified scope: ${d.verificationScope}`
            : d.notes || "The Nanded coordinator updated your verification review.",
        link: "/expert",
        type: "VERIFICATION",
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: `EXPERT_VERIFICATION_${d.verificationStatus}`,
      entityType: "ExpertProfile",
      entityId: id,
      metadata: {
        fromStatus: expert.verificationStatus,
        toStatus: d.verificationStatus,
        scope: d.verificationScope,
      },
    });

    emitRealtimeEvent("EXPERT_VERIFIED", id);

    return NextResponse.json({ expert: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Admin verification PATCH error:", err);
    return NextResponse.json(
      { error: "Unable to update verification." },
      { status: 500 }
    );
  }
}
