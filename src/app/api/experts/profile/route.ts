import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog, signFileUrl } from "@/lib/security";
import { emitRealtimeEvent } from "@/lib/realtime";

const profileSchema = z.object({
  headline: z.string().trim().min(5, "Headline must be at least 5 characters").max(160),
  bio: z.string().trim().min(20, "Bio must be at least 20 characters").max(2500),
  qualifications: z.string().trim().min(3, "Add your qualifications or certifications").max(500),
  licences: z.string().trim().max(400).optional().nullable(),
  yearsExperience: z.coerce.number().int().min(0).max(65),
  consultationModes: z.array(z.enum(["ONLINE", "IN_PERSON"])).min(1),
  portfolioSummary: z.string().trim().max(1500).optional().nullable(),
  whatsappConsent: z.boolean().default(true),
  phone: z.string().trim().min(8, "Enter a valid phone number").max(20),
  whatsappNumber: z.string().trim().max(20).optional().nullable(),
  locality: z.string().trim().max(80).optional().nullable(),
  categoryId: z.string().min(1, "Select a primary category"),
  subcategoryId: z.string().optional().nullable(),
  skillNames: z.array(z.string().trim().min(2).max(60)).min(1, "Add at least one skill").max(12),
  serviceLocalities: z.array(z.string().trim().min(2).max(80)).min(1).max(10),
});

export async function GET() {
  try {
    const user = await requireUser(["EXPERT", "ADMIN"]);
    const profile = await prisma.expertProfile.findUnique({
      where: { userId: user.id },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            whatsappNumber: true,
            city: true,
            locality: true,
          },
        },
        categories: { include: { category: true, subcategory: true } },
        skills: { include: { skill: true } },
        serviceAreas: true,
        verificationDocuments: { orderBy: { createdAt: "desc" } },
        verificationChecks: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    });

    if (!profile) {
      return NextResponse.json({ profile: null });
    }

    return NextResponse.json({
      profile: {
        ...profile,
        verificationDocuments: profile.verificationDocuments.map((d) => ({
          ...d,
          signedUrl: signFileUrl(d.storedKey),
        })),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Expert profile GET error:", err);
    return NextResponse.json({ error: "Unable to load expert profile." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(["EXPERT", "ADMIN"]);
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data." },
        { status: 400 }
      );
    }

    const d = parsed.data;

    const profile = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          phone: d.phone,
          whatsappNumber: d.whatsappNumber || d.phone,
          locality: d.locality || undefined,
        },
      });

      const upserted = await tx.expertProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          headline: d.headline,
          bio: d.bio,
          qualifications: d.qualifications,
          licences: d.licences || null,
          yearsExperience: d.yearsExperience,
          consultationFee: 0,
          pricingModel: "PLATFORM_FEE",
          consultationModes: d.consultationModes.join(","),
          portfolioSummary: d.portfolioSummary || null,
          publishContactConsent: false,
          whatsappConsent: d.whatsappConsent,
          verificationStatus: "PENDING",
        },
        update: {
          headline: d.headline,
          bio: d.bio,
          qualifications: d.qualifications,
          licences: d.licences || null,
          yearsExperience: d.yearsExperience,
          consultationFee: 0,
          pricingModel: "PLATFORM_FEE",
          consultationModes: d.consultationModes.join(","),
          portfolioSummary: d.portfolioSummary || null,
          whatsappConsent: d.whatsappConsent,
        },
      });

      await tx.expertCategory.deleteMany({ where: { expertId: upserted.id } });
      await tx.expertCategory.create({
        data: {
          expertId: upserted.id,
          categoryId: d.categoryId,
          subcategoryId: d.subcategoryId || null,
        },
      });

      await tx.expertSkill.deleteMany({ where: { expertId: upserted.id } });
      for (const rawSkill of d.skillNames) {
        const slug = rawSkill
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        if (!slug) continue;

        const skill = await tx.skill.upsert({
          where: { slug },
          create: {
            name: rawSkill,
            slug,
            categoryId: d.categoryId,
          },
          update: {},
        });

        await tx.expertSkill.create({
          data: {
            expertId: upserted.id,
            skillId: skill.id,
            level: "CORE",
          },
        });
      }

      await tx.serviceArea.deleteMany({ where: { expertId: upserted.id } });
      for (const loc of d.serviceLocalities) {
        await tx.serviceArea.create({
          data: {
            expertId: upserted.id,
            city: "Nanded",
            locality: loc,
            radiusKm: 15,
          },
        });
      }

      return upserted;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "EXPERT_PROFILE_SAVED",
      entityType: "ExpertProfile",
      entityId: profile.id,
      metadata: { categoryId: d.categoryId },
    });

    emitRealtimeEvent("EXPERT_PROFILE_UPDATED", profile.id);

    return NextResponse.json({ profile });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Expert profile POST error:", err);
    return NextResponse.json(
      { error: "Unable to save expert profile." },
      { status: 500 }
    );
  }
}
