import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const reviewSchema = z.object({
  expertId: z.string().min(1),
  consultationId: z.string().optional().nullable(),
  problemId: z.string().optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(10, "Please share specific outcome feedback (10+ characters)").max(1500),
  wouldRecommend: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    // Ensure user actually engaged this expert (completed consultation or completed problem with accepted proposal)
    const engagement = await prisma.consultation.findFirst({
      where: {
        userId: user.id,
        expertId: d.expertId,
        ...(d.consultationId ? { id: d.consultationId } : {}),
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
    });

    const acceptedProposal = await prisma.proposal.findFirst({
      where: {
        expertId: d.expertId,
        status: "ACCEPTED",
        problem: { userId: user.id },
      },
    });

    if (!engagement && !acceptedProposal && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Reviews can only be submitted after working with an expert on Launcher." },
        { status: 403 }
      );
    }

    const review = await prisma.review.create({
      data: {
        userId: user.id,
        expertId: d.expertId,
        consultationId: d.consultationId || engagement?.id || null,
        problemId: d.problemId || engagement?.problemId || null,
        rating: d.rating,
        title: d.title,
        comment: d.comment,
        wouldRecommend: d.wouldRecommend,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "REVIEW_CREATED",
      entityType: "Review",
      entityId: review.id,
      metadata: { expertId: d.expertId, rating: d.rating },
    });

    emitRealtimeEvent("REVIEW_CREATED", d.expertId);

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Review POST error:", err);
    return NextResponse.json({ error: "Unable to submit review." }, { status: 500 });
  }
}
