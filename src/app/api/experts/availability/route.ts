import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";

const availabilitySchema = z.object({
  availabilityStatus: z.enum(["AVAILABLE", "BUSY", "PAUSED"]),
  availabilityNotes: z.string().trim().max(300).optional().nullable(),
  weeklySlotsJson: z.string().max(2000).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser(["EXPERT", "ADMIN"]);
    const body = await req.json();
    const parsed = availabilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid availability status." },
        { status: 400 }
      );
    }

    const updated = await prisma.expertProfile.update({
      where: { userId: user.id },
      data: {
        availabilityStatus: parsed.data.availabilityStatus,
        ...(parsed.data.availabilityNotes !== undefined
          ? { availabilityNotes: parsed.data.availabilityNotes }
          : {}),
        ...(parsed.data.weeklySlotsJson !== undefined
          ? { weeklySlotsJson: parsed.data.weeklySlotsJson }
          : {}),
      },
    });

    return NextResponse.json({ profile: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Availability PATCH error:", err);
    return NextResponse.json(
      { error: "Unable to update availability." },
      { status: 500 }
    );
  }
}
