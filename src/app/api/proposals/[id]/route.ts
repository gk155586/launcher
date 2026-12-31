import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const patchProposalSchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED", "WITHDRAWN"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const proposal = await prisma.proposal.findUnique({
      where: { id },
      include: {
        problem: true,
        expert: { include: { user: { select: { id: true, name: true } } } },
      },
    });

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const nextStatus = parsed.data.status;
    const isOwnerOrAdmin =
      proposal.problem.userId === user.id || user.role === "ADMIN";
    const isAuthorExpert = proposal.expert.userId === user.id;

    if (nextStatus === "WITHDRAWN" && !isAuthorExpert && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Only the submitting expert can withdraw." }, { status: 403 });
    }
    if ((nextStatus === "ACCEPTED" || nextStatus === "DECLINED") && !isOwnerOrAdmin) {
      return NextResponse.json(
        { error: "Only the problem owner or coordinator can accept or decline." },
        { status: 403 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.proposal.update({
        where: { id },
        data: { status: nextStatus },
      });

      if (nextStatus === "ACCEPTED") {
        await tx.problem.update({
          where: { id: proposal.problemId },
          data: { status: "IN_PROGRESS" },
        });
      }

      return p;
    });

    if (nextStatus === "ACCEPTED" || nextStatus === "DECLINED") {
      await prisma.notification.create({
        data: {
          userId: proposal.expert.userId,
          title:
            nextStatus === "ACCEPTED"
              ? `Proposal accepted for "${proposal.problem.title}"`
              : `Proposal update for "${proposal.problem.title}"`,
          body:
            nextStatus === "ACCEPTED"
              ? "You can now coordinate scheduling and follow-up in the workspace."
              : "The business owner declined this proposal.",
          link: `/problems/${proposal.problemId}`,
          type: "PROPOSAL",
        },
      });
    }

    await recordAuditLog({
      actorId: user.id,
      action: `PROPOSAL_${nextStatus}`,
      entityType: "Proposal",
      entityId: id,
      metadata: { problemId: proposal.problemId },
    });

    return NextResponse.json({ proposal: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Proposal PATCH error:", err);
    return NextResponse.json({ error: "Unable to update proposal." }, { status: 500 });
  }
}
