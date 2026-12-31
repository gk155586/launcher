import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { buildWhatsAppUrl, recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const unlockSchema = z.object({
  expertId: z.string().min(1),
  problemId: z.string().optional().nullable(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const unlocks = await prisma.contactUnlock.findMany({
      where: { userId: user.id, status: "PAID" },
      orderBy: { paidAt: "desc" },
      include: {
        expert: {
          include: {
            user: {
              select: { name: true, email: true, phone: true, whatsappNumber: true, locality: true },
            },
          },
        },
      },
    });

    return NextResponse.json({
      unlocks: unlocks.map((u) => ({
        id: u.id,
        expertId: u.expertId,
        expertName: u.expert.user.name,
        headline: u.expert.headline,
        amountPaid: u.amountPaid,
        invoiceNumber: u.invoiceNumber,
        paidAt: u.paidAt,
        phone: u.expert.user.phone,
        whatsappNumber: u.expert.user.whatsappNumber,
        email: u.expert.user.email,
        whatsappUrl: buildWhatsAppUrl(
          u.expert.user.whatsappNumber || u.expert.user.phone,
          `Namaste ${u.expert.user.name}, I connected with you via Launcher.`
        ),
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to load unlocked contacts." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid expert selection." }, { status: 400 });
    }

    const { expertId, problemId } = parsed.data;
    const expert = await prisma.expertProfile.findUnique({
      where: { id: expertId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            whatsappNumber: true,
            isActive: true,
          },
        },
      },
    });

    if (!expert || !expert.user.isActive) {
      return NextResponse.json({ error: "Expert not found." }, { status: 404 });
    }
    if (expert.userId === user.id) {
      return NextResponse.json(
        { error: "This is your own profile." },
        { status: 400 }
      );
    }

    const existing = await prisma.contactUnlock.findUnique({
      where: {
        userId_expertId: {
          userId: user.id,
          expertId,
        },
      },
    });

    if (existing && existing.status === "PAID") {
      return NextResponse.json({
        unlock: existing,
        contact: {
          phone: expert.user.phone,
          whatsappNumber: expert.user.whatsappNumber,
          email: expert.user.email,
          whatsappUrl: buildWhatsAppUrl(
            expert.user.whatsappNumber || expert.user.phone,
            `Namaste ${expert.user.name}, I connected with you on Launcher.`
          ),
        },
      });
    }

    const setting = await getPlatformSetting();
    const amountPaid = setting.platformConnectionFee;
    const invoiceNumber = `NS-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`;

    const unlock = await prisma.contactUnlock.upsert({
      where: {
        userId_expertId: { userId: user.id, expertId },
      },
      create: {
        userId: user.id,
        expertId,
        problemId: problemId || null,
        amountPaid,
        status: "PAID",
        invoiceNumber,
        gatewayRef: `PF-${Date.now().toString(36).toUpperCase()}`,
      },
      update: {
        amountPaid,
        status: "PAID",
        invoiceNumber,
        paidAt: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        userId: expert.userId,
        title: `${user.name} unlocked your contact via Launcher`,
        body: `Platform connection confirmed (${invoiceNumber}). Expect their call/WhatsApp shortly.`,
        link: problemId ? `/problems/${problemId}` : "/expert-desk",
        type: "MATCH",
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "EXPERT_CONTACT_UNLOCKED",
      entityType: "ContactUnlock",
      entityId: unlock.id,
      metadata: { expertId, amountPaid, invoiceNumber },
    });

    emitRealtimeEvent("CONTACT_UNLOCKED", expertId);

    return NextResponse.json(
      {
        unlock,
        contact: {
          phone: expert.user.phone,
          whatsappNumber: expert.user.whatsappNumber,
          email: expert.user.email,
          whatsappUrl: buildWhatsAppUrl(
            expert.user.whatsappNumber || expert.user.phone,
            `Namaste ${expert.user.name}, I unlocked your contact on Launcher.`
          ),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Contact unlock POST error:", err);
    return NextResponse.json(
      { error: "Unable to process platform fee unlock." },
      { status: 500 }
    );
  }
}
