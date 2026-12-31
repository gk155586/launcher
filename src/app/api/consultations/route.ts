import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const consultationSchema = z.object({
  expertId: z.string().min(1),
  problemId: z.string().optional().nullable(),
  proposalId: z.string().optional().nullable(),
  scheduledFor: z.string().min(1),
  mode: z.enum(["ONLINE", "IN_PERSON"]).default("ONLINE"),
  locationOrLink: z.string().trim().max(300).optional().nullable(),
  agenda: z.string().trim().min(5, "Please describe the consultation agenda").max(1500),
  whatsappHandoffAllowed: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = consultationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid consultation request." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const expert = await prisma.expertProfile.findUnique({
      where: { id: d.expertId },
      include: { user: { select: { id: true, name: true } } },
    });

    if (!expert) {
      return NextResponse.json({ error: "Expert not found." }, { status: 404 });
    }
    if (expert.userId === user.id) {
      return NextResponse.json(
        { error: "You cannot book a consultation with yourself." },
        { status: 400 }
      );
    }

    // Require that user has unlocked contact via platform fee before booking directly
    const unlock = await prisma.contactUnlock.findUnique({
      where: { userId_expertId: { userId: user.id, expertId: expert.id } },
    });
    if ((!unlock || unlock.status !== "PAID") && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Please unlock this expert's contact with the single platform fee first." },
        { status: 402 }
      );
    }

    const scheduledDate = new Date(d.scheduledFor);
    if (Number.isNaN(scheduledDate.getTime())) {
      return NextResponse.json({ error: "Invalid consultation date/time." }, { status: 400 });
    }

    const consultation = await prisma.consultation.create({
      data: {
        problemId: d.problemId || null,
        proposalId: d.proposalId || null,
        userId: user.id,
        expertId: expert.id,
        scheduledFor: scheduledDate,
        mode: d.mode,
        locationOrLink:
          d.locationOrLink ||
          (d.mode === "IN_PERSON"
            ? "Nanded (Exact venue shared upon confirmation)"
            : "Video / Phone Call"),
        agenda: d.agenda,
        status: "REQUESTED",
        whatsappHandoffAllowed: d.whatsappHandoffAllowed,
      },
    });

    await prisma.notification.create({
      data: {
        userId: expert.userId,
        title: `New consultation request from ${user.name}`,
        body: `${d.mode} session on ${scheduledDate.toLocaleDateString("en-IN")} • ${d.agenda.slice(0, 80)}`,
        link: d.problemId ? `/problems/${d.problemId}` : "/expert-desk/consultations",
        type: "CONSULTATION",
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "CONSULTATION_REQUESTED",
      entityType: "Consultation",
      entityId: consultation.id,
      metadata: { expertId: expert.id },
    });

    emitRealtimeEvent("CONSULTATION_UPDATED", consultation.id);

    return NextResponse.json({ consultation }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Consultation POST error:", err);
    return NextResponse.json(
      { error: "Unable to request consultation." },
      { status: 500 }
    );
  }
}
