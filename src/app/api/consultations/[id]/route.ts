import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const patchConsultationSchema = z.object({
  status: z.enum(["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"]).optional(),
  locationOrLink: z.string().trim().max(300).optional(),
  outcomeNotes: z.string().trim().max(2000).optional(),
  paymentAction: z.enum(["MARK_PAID", "REFUND"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const consultation = await prisma.consultation.findUnique({
      where: { id },
      include: {
        expert: { include: { user: { select: { id: true, name: true } } } },
        payment: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: "Consultation not found." }, { status: 404 });
    }

    const isClient = consultation.userId === user.id;
    const isExpert = consultation.expert.userId === user.id;
    const isAdmin = user.role === "ADMIN";

    if (!isClient && !isExpert && !isAdmin) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = patchConsultationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid consultation update." }, { status: 400 });
    }

    const d = parsed.data;

    if (d.status === "CONFIRMED" && !isExpert && !isAdmin) {
      return NextResponse.json(
        { error: "Only the expert or coordinator can confirm a consultation." },
        { status: 403 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.consultation.update({
        where: { id },
        data: {
          ...(d.status ? { status: d.status } : {}),
          ...(d.locationOrLink !== undefined ? { locationOrLink: d.locationOrLink } : {}),
          ...(d.outcomeNotes !== undefined ? { outcomeNotes: d.outcomeNotes } : {}),
        },
      });

      if (d.status === "COMPLETED" && consultation.problemId) {
        await tx.problem.update({
          where: { id: consultation.problemId },
          data: { status: "COMPLETED", closedAt: new Date() },
        });
      }

      if (d.paymentAction === "MARK_PAID" && consultation.payment) {
        await tx.payment.update({
          where: { id: consultation.payment.id },
          data: {
            status: "PAID",
            paidAt: new Date(),
            gatewayRef: `PILOT-RZP-${Date.now().toString(36).toUpperCase()}`,
          },
        });
      } else if (d.paymentAction === "REFUND" && isAdmin && consultation.payment) {
        await tx.payment.update({
          where: { id: consultation.payment.id },
          data: {
            status: "REFUNDED",
            refundedAt: new Date(),
          },
        });
      }

      return c;
    });

    const recipientId = isExpert ? consultation.userId : consultation.expert.userId;
    if (d.status) {
      await prisma.notification.create({
        data: {
          userId: recipientId,
          title: `Consultation ${d.status.toLowerCase()}`,
          body: `Your consultation scheduled for ${consultation.scheduledFor.toLocaleDateString("en-IN")} is now ${d.status}.`,
          link: isExpert ? "/dashboard" : "/expert",
          type: "CONSULTATION",
        },
      });
    }

    await recordAuditLog({
      actorId: user.id,
      action: "CONSULTATION_UPDATED",
      entityType: "Consultation",
      entityId: id,
      metadata: d,
    });

    emitRealtimeEvent("CONSULTATION_UPDATED", id);

    return NextResponse.json({ consultation: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Consultation PATCH error:", err);
    return NextResponse.json({ error: "Unable to update consultation." }, { status: 500 });
  }
}
