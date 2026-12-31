import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const messageSchema = z.object({
  problemId: z.string().optional().nullable(),
  consultationId: z.string().optional().nullable(),
  body: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`msg:${ip}`, 40, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Messaging rate limit reached. Please slow down." },
      { status: 429 }
    );
  }

  try {
    const user = await requireUser();
    const raw = await req.json();
    const parsed = messageSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message." },
        { status: 400 }
      );
    }

    const { problemId, consultationId, body } = parsed.data;
    if (!problemId && !consultationId) {
      return NextResponse.json(
        { error: "Provide problemId or consultationId." },
        { status: 400 }
      );
    }

    if (problemId) {
      const problem = await prisma.problem.findUnique({
        where: { id: problemId },
        include: { invites: true, proposals: true },
      });
      if (!problem) {
        return NextResponse.json({ error: "Problem not found." }, { status: 404 });
      }
      const allowed =
        problem.userId === user.id ||
        user.role === "ADMIN" ||
        (user.expertProfileId !== null &&
          (problem.invites.some((i) => i.expertId === user.expertProfileId) ||
            problem.proposals.some((p) => p.expertId === user.expertProfileId)));

      if (!allowed) {
        return NextResponse.json({ error: "Not authorized for this workspace." }, { status: 403 });
      }

      const msg = await prisma.message.create({
        data: {
          problemId,
          consultationId: consultationId || null,
          senderId: user.id,
          body,
          isCoordinatorNote: user.role === "ADMIN",
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      });

      if (problem.userId !== user.id) {
        await prisma.notification.create({
          data: {
            userId: problem.userId,
            title: `New message from ${user.name}`,
            body: body.slice(0, 90),
            link: `/problems/${problemId}`,
            type: "INFO",
          },
        });
      }

      emitRealtimeEvent("MESSAGE_SENT", problemId);
      return NextResponse.json({ message: msg }, { status: 201 });
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId! },
      include: { expert: true },
    });
    if (!consultation) {
      return NextResponse.json({ error: "Consultation not found." }, { status: 404 });
    }

    const allowed =
      consultation.userId === user.id ||
      consultation.expert.userId === user.id ||
      user.role === "ADMIN";
    if (!allowed) {
      return NextResponse.json({ error: "Not authorized." }, { status: 403 });
    }

    const msg = await prisma.message.create({
      data: {
        consultationId: consultation.id,
        problemId: consultation.problemId,
        senderId: user.id,
        body,
        isCoordinatorNote: user.role === "ADMIN",
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Message POST error:", err);
    return NextResponse.json({ error: "Unable to send message." }, { status: 500 });
  }
}
