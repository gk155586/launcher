import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { buildWhatsAppUrl } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireUser();

    const where =
      user.role === "ADMIN"
        ? {}
        : user.role === "EXPERT" && user.expertProfileId
          ? {
              OR: [{ userId: user.id }, { expertId: user.expertProfileId }],
            }
          : { userId: user.id };

    const consultations = await prisma.consultation.findMany({
      where,
      orderBy: { scheduledFor: "desc" },
      include: {
        problem: { select: { id: true, title: true } },
        user: { select: { id: true, name: true, businessName: true, whatsappNumber: true, phone: true } },
        expert: {
          include: {
            user: { select: { id: true, name: true, whatsappNumber: true, phone: true } },
          },
        },
        payment: true,
        reviews: { select: { id: true, rating: true } },
      },
    });

    const formatted = consultations.map((c) => {
      const canHandoff =
        c.whatsappHandoffAllowed &&
        ["CONFIRMED", "COMPLETED"].includes(c.status);

      const expertWhatsappUrl =
        canHandoff && c.expert.whatsappConsent
          ? buildWhatsAppUrl(
              c.expert.user.whatsappNumber || c.expert.user.phone,
              `Namaste ${c.expert.user.name}, this is ${c.user.name} from Launcher regarding our ${c.mode} consultation.`
            )
          : null;

      const clientWhatsappUrl = canHandoff
        ? buildWhatsAppUrl(
            c.user.whatsappNumber || c.user.phone,
            `Namaste ${c.user.name}, this is ${c.expert.user.name} from Launcher confirming our scheduled consultation.`
          )
        : null;

      return {
        ...c,
        expertWhatsappUrl,
        clientWhatsappUrl,
        user: {
          id: c.user.id,
          name: c.user.name,
          businessName: c.user.businessName,
        },
        expert: {
          id: c.expert.id,
          userId: c.expert.userId,
          headline: c.expert.headline,
          user: {
            id: c.expert.user.id,
            name: c.expert.user.name,
          },
        },
      };
    });

    return NextResponse.json({ consultations: formatted });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Consultations mine GET error:", err);
    return NextResponse.json({ error: "Unable to load consultations." }, { status: 500 });
  }
}
