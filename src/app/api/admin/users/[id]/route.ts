import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const userAdminSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireUser(["ADMIN"]);
    const { id } = await context.params;
    if (id === admin.id) {
      return NextResponse.json(
        { error: "You cannot deactivate your own coordinator account." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = userAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user update." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!parsed.data.isActive) {
      await prisma.session.deleteMany({ where: { userId: id } });
    }

    await recordAuditLog({
      actorId: admin.id,
      action: parsed.data.isActive ? "USER_ACTIVATED" : "USER_SUSPENDED",
      entityType: "User",
      entityId: id,
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to update user." }, { status: 500 });
  }
}
