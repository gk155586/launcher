import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { recordAuditLog } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const updateSettingSchema = z.object({
  platformConnectionFee: z.coerce
    .number()
    .int()
    .min(0, "Platform fee cannot be negative")
    .max(50000, "Platform fee cannot exceed ₹50,000"),
  feeDescription: z.string().trim().min(5).max(300).optional(),
});

export async function GET() {
  const setting = await getPlatformSetting();
  return NextResponse.json({ setting });
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireUser(["ADMIN"]);
    const body = await req.json();
    const parsed = updateSettingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid fee value." },
        { status: 400 }
      );
    }

    const updated = await prisma.platformSetting.upsert({
      where: { id: "global" },
      create: {
        id: "global",
        platformConnectionFee: parsed.data.platformConnectionFee,
        feeDescription:
          parsed.data.feeDescription ||
          "One-time platform access fee to unlock verified expert phone, WhatsApp & email details.",
        updatedById: admin.id,
      },
      update: {
        platformConnectionFee: parsed.data.platformConnectionFee,
        ...(parsed.data.feeDescription
          ? { feeDescription: parsed.data.feeDescription }
          : {}),
        updatedById: admin.id,
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "PLATFORM_FEE_UPDATED",
      entityType: "PlatformSetting",
      entityId: "global",
      metadata: { platformConnectionFee: updated.platformConnectionFee },
    });

    emitRealtimeEvent("PLATFORM_FEE_UPDATED", "global");

    return NextResponse.json({ setting: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Admin settings PATCH error:", err);
    return NextResponse.json({ error: "Unable to update platform fee." }, { status: 500 });
  }
}
