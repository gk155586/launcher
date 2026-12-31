import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { parseCsvModes } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/security";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const [expert, viewer, setting] = await Promise.all([
      prisma.expertProfile.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              city: true,
              locality: true,
              phone: true,
              whatsappNumber: true,
              isActive: true,
            },
          },
          categories: {
            include: { category: true, subcategory: true },
          },
          skills: { include: { skill: true } },
          serviceAreas: true,
          reviews: {
            where: { isModeratedHidden: false },
            orderBy: { createdAt: "desc" },
            include: {
              user: { select: { name: true, businessName: true, city: true } },
            },
          },
          consultations: {
            where: { status: "COMPLETED" },
            select: { id: true, problemId: true },
          },
          proposals: {
            where: {
              status: "ACCEPTED",
              problem: { status: { in: ["COMPLETED", "CLOSED"] } },
            },
            select: { problemId: true },
          },
          verificationChecks: {
            orderBy: { createdAt: "desc" },
            take: 3,
            select: {
              toStatus: true,
              scopeStatement: true,
              createdAt: true,
            },
          },
        },
      }),
      getCurrentUser(),
      getPlatformSetting(),
    ]);

    if (!expert || !expert.user.isActive) {
      return NextResponse.json({ error: "Expert not found." }, { status: 404 });
    }

    // Check if viewer has unlocked this expert via platform fee (or is Admin / self)
    const unlockRecord = viewer
      ? await prisma.contactUnlock.findUnique({
          where: { userId_expertId: { userId: viewer.id, expertId: expert.id } },
        })
      : null;

    const contactUnlocked =
      viewer?.role === "ADMIN" ||
      viewer?.id === expert.userId ||
      unlockRecord?.status === "PAID";

    const reviewCount = expert.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Math.round(
            (expert.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10
          ) / 10
        : 0;

    const solvedKeys = new Set<string>();
    for (const c of expert.consultations) {
      solvedKeys.add(c.problemId ? `p:${c.problemId}` : `c:${c.id}`);
    }
    for (const p of expert.proposals) {
      solvedKeys.add(`p:${p.problemId}`);
    }

    return NextResponse.json({
      platformConnectionFee: setting.platformConnectionFee,
      expert: {
        id: expert.id,
        userId: expert.userId,
        name: expert.user.name,
        city: expert.user.city,
        locality: expert.user.locality,
        headline: expert.headline,
        bio: expert.bio,
        qualifications: expert.qualifications,
        licences: expert.licences,
        yearsExperience: expert.yearsExperience,
        consultationModes: parseCsvModes(expert.consultationModes),
        availabilityStatus: expert.availabilityStatus,
        availabilityNotes: expert.availabilityNotes,
        verificationStatus: expert.verificationStatus,
        verificationScope: expert.verificationScope,
        verifiedAt: expert.verifiedAt,
        portfolioSummary: expert.portfolioSummary,
        contactUnlocked,
        contactPhone: contactUnlocked ? expert.user.phone : null,
        contactWhatsapp: contactUnlocked ? expert.user.whatsappNumber : null,
        contactEmail: contactUnlocked ? expert.user.email : null,
        whatsappUrl: contactUnlocked
          ? buildWhatsAppUrl(
              expert.user.whatsappNumber || expert.user.phone,
              `Namaste ${expert.user.name}, I unlocked your contact on Launcher.`
            )
          : null,
        categories: expert.categories.map((c) => ({
          categoryId: c.categoryId,
          categoryName: c.category.name,
          categorySlug: c.category.slug,
          disclaimer: c.category.disclaimer,
          subcategoryId: c.subcategoryId,
          subcategoryName: c.subcategory?.name ?? null,
        })),
        skills: expert.skills.map((s) => ({
          id: s.skill.id,
          name: s.skill.name,
          level: s.level,
        })),
        serviceAreas: expert.serviceAreas,
        reviews: expert.reviews,
        verificationChecks: expert.verificationChecks,
        avgRating,
        reviewCount,
        problemsSolvedCount: solvedKeys.size,
      },
    });
  } catch (err) {
    console.error("Expert detail GET error:", err);
    return NextResponse.json(
      { error: "Unable to load expert profile." },
      { status: 500 }
    );
  }
}
