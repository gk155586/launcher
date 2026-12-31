import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { checkRateLimit, getClientIp, recordAuditLog } from "@/lib/security";

const reportSchema = z.object({
  targetType: z.enum(["EXPERT", "PROBLEM", "REVIEW", "USER"]),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3).max(160),
  details: z.string().trim().min(10, "Please explain the issue").max(2000),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`report:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reports submitted." }, { status: 429 });
  }

  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details." },
        { status: 400 }
      );
    }

    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        ...parsed.data,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "SAFETY_REPORT_FILED",
      entityType: "Report",
      entityId: report.id,
      metadata: { targetType: parsed.data.targetType, targetId: parsed.data.targetId },
      ipAddress: ip,
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to submit report." }, { status: 500 });
  }
}
