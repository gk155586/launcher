import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

export async function GET() {
  try {
    await requireUser(["ADMIN"]);
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        reporter: { select: { name: true, email: true } },
      },
    });
    return NextResponse.json({ reports });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to load reports." }, { status: 500 });
  }
}

const moderateSchema = z.object({
  reportId: z.string().optional(),
  status: z.enum(["OPEN", "INVESTIGATING", "RESOLVED", "DISMISSED"]).optional(),
  resolutionNotes: z.string().trim().max(1000).optional(),
  reviewId: z.string().optional(),
  hideReview: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireUser(["ADMIN"]);
    const body = await req.json();
    const parsed = moderateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid moderation payload." }, { status: 400 });
    }

    const d = parsed.data;
    if (d.reportId && d.status) {
      const report = await prisma.report.update({
        where: { id: d.reportId },
        data: {
          status: d.status,
          resolutionNotes: d.resolutionNotes ?? null,
          resolvedAt: ["RESOLVED", "DISMISSED"].includes(d.status)
            ? new Date()
            : null,
        },
      });
      await recordAuditLog({
        actorId: admin.id,
        action: `REPORT_${d.status}`,
        entityType: "Report",
        entityId: report.id,
        metadata: { notes: d.resolutionNotes },
      });
      return NextResponse.json({ report });
    }

    if (d.reviewId && d.hideReview !== undefined) {
      const review = await prisma.review.update({
        where: { id: d.reviewId },
        data: { isModeratedHidden: d.hideReview },
      });
      await recordAuditLog({
        actorId: admin.id,
        action: d.hideReview ? "REVIEW_HIDDEN" : "REVIEW_RESTORED",
        entityType: "Review",
        entityId: review.id,
      });
      return NextResponse.json({ review });
    }

    return NextResponse.json({ error: "Specify reportId or reviewId." }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to moderate." }, { status: 500 });
  }
}
