import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const statusSchema = z.object({
  status: z.enum(["OPEN", "MATCHED", "IN_PROGRESS", "COMPLETED", "CLOSED"]).optional(),
  clarifiedSummary: z.string().trim().max(1000).optional(),
  coordinatorNotes: z.string().trim().max(2000).optional(),
  urgency: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const problem = await prisma.problem.findUnique({ where: { id } });

    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    if (problem.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the problem owner or local coordinator can update this request." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.problem.update({
      where: { id },
      data: {
        ...(d.status ? { status: d.status } : {}),
        ...(d.status === "COMPLETED" || d.status === "CLOSED"
          ? { closedAt: new Date() }
          : {}),
        ...(d.clarifiedSummary !== undefined
          ? { clarifiedSummary: d.clarifiedSummary }
          : {}),
        ...(d.coordinatorNotes !== undefined && user.role === "ADMIN"
          ? { coordinatorNotes: d.coordinatorNotes }
          : {}),
        ...(d.urgency ? { urgency: d.urgency } : {}),
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "PROBLEM_UPDATED",
      entityType: "Problem",
      entityId: id,
      metadata: d,
    });

    emitRealtimeEvent("PROBLEM_UPDATED", id);

    return NextResponse.json({ problem: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Problem status PATCH error:", err);
    return NextResponse.json(
      { error: "Unable to update problem." },
      { status: 500 }
    );
  }
}
