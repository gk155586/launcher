import { prisma } from "./prisma";
import { parseCsvModes } from "./constants";
import type { MatchExpertInput } from "./matching";

export interface PublicExpertSummary {
  id: string;
  userId: string;
  name: string;
  city: string;
  locality: string | null;
  headline: string;
  bio: string;
  qualifications: string;
  licences: string | null;
  yearsExperience: number;
  consultationModes: string[];
  availabilityStatus: string;
  availabilityNotes: string | null;
  responseRatePct: number;
  avgResponseHours: number;
  verificationStatus: string;
  verificationScope: string | null;
  verifiedAt: string | null;
  isFeatured: boolean;
  portfolioSummary: string | null;
  categories: Array<{
    categoryId: string;
    categoryName: string;
    categorySlug: string;
    subcategoryId: string | null;
    subcategoryName: string | null;
  }>;
  skills: Array<{
    id: string;
    name: string;
    level: string;
  }>;
  serviceAreas: Array<{
    id: string;
    city: string;
    locality: string;
    radiusKm: number;
  }>;
  avgRating: number;
  reviewCount: number;
  problemsSolvedCount: number; // Strictly computed from real DB completions
}

export async function fetchExpertsForDirectory(filters?: {
  q?: string;
  categorySlug?: string;
  locality?: string;
  mode?: string;
  verifiedOnly?: boolean;
  includeUnverified?: boolean;
}): Promise<PublicExpertSummary[]> {
  const rows = await prisma.expertProfile.findMany({
    where: {
      ...(filters?.verifiedOnly
        ? { verificationStatus: "VERIFIED" }
        : filters?.includeUnverified
          ? {}
          : { verificationStatus: { not: "REJECTED" } }),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          city: true,
          locality: true,
          isActive: true,
        },
      },
      categories: {
        include: {
          category: true,
          subcategory: true,
        },
      },
      skills: {
        include: {
          skill: true,
        },
      },
      serviceAreas: true,
      reviews: {
        where: { isModeratedHidden: false },
        select: { rating: true },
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
    },
    orderBy: [
      { verificationStatus: "asc" },
      { isFeatured: "desc" },
      { yearsExperience: "desc" },
    ],
  });

  const activeRows = rows.filter((r) => r.user.isActive);

  const mapped: PublicExpertSummary[] = activeRows.map((e) => {
    const ratingSum = e.reviews.reduce((acc, r) => acc + r.rating, 0);
    const reviewCount = e.reviews.length;
    const avgRating =
      reviewCount > 0 ? Math.round((ratingSum / reviewCount) * 10) / 10 : 0;

    // Count distinct real solved problems/consultations from DB
    const solvedKeys = new Set<string>();
    for (const c of e.consultations) {
      solvedKeys.add(c.problemId ? `p:${c.problemId}` : `c:${c.id}`);
    }
    for (const p of e.proposals) {
      solvedKeys.add(`p:${p.problemId}`);
    }

    return {
      id: e.id,
      userId: e.userId,
      name: e.user.name,
      city: e.user.city,
      locality: e.user.locality,
      headline: e.headline,
      bio: e.bio,
      qualifications: e.qualifications,
      licences: e.licences,
      yearsExperience: e.yearsExperience,
      consultationModes: parseCsvModes(e.consultationModes),
      availabilityStatus: e.availabilityStatus,
      availabilityNotes: e.availabilityNotes,
      responseRatePct: e.responseRatePct,
      avgResponseHours: e.avgResponseHours,
      verificationStatus: e.verificationStatus,
      verificationScope: e.verificationScope,
      verifiedAt: e.verifiedAt ? e.verifiedAt.toISOString() : null,
      isFeatured: e.isFeatured,
      portfolioSummary: e.portfolioSummary,
      // Note: Contact details (phone/whatsapp/email) are NEVER returned in public directory!
      categories: e.categories.map((c) => ({
        categoryId: c.categoryId,
        categoryName: c.category.name,
        categorySlug: c.category.slug,
        subcategoryId: c.subcategoryId,
        subcategoryName: c.subcategory?.name ?? null,
      })),
      skills: e.skills.map((s) => ({
        id: s.skill.id,
        name: s.skill.name,
        level: s.level,
      })),
      serviceAreas: e.serviceAreas.map((a) => ({
        id: a.id,
        city: a.city,
        locality: a.locality,
        radiusKm: a.radiusKm,
      })),
      avgRating,
      reviewCount,
      problemsSolvedCount: solvedKeys.size,
    };
  });

  mapped.sort((a, b) => {
    const aRank =
      a.verificationStatus === "VERIFIED"
        ? 3
        : a.verificationStatus === "UNDER_REVIEW"
          ? 2
          : 1;
    const bRank =
      b.verificationStatus === "VERIFIED"
        ? 3
        : b.verificationStatus === "UNDER_REVIEW"
          ? 2
          : 1;
    if (bRank !== aRank) return bRank - aRank;
    if (b.problemsSolvedCount !== a.problemsSolvedCount) {
      return b.problemsSolvedCount - a.problemsSolvedCount;
    }
    return b.avgRating - a.avgRating;
  });

  return mapped.filter((item) => {
    if (filters?.categorySlug) {
      const catMatch = item.categories.some(
        (c) => c.categorySlug === filters.categorySlug
      );
      if (!catMatch) return false;
    }
    if (filters?.locality) {
      const loc = filters.locality.toLowerCase();
      const locMatch =
        (item.locality?.toLowerCase().includes(loc) ?? false) ||
        item.serviceAreas.some((a) => a.locality.toLowerCase().includes(loc));
      if (!locMatch) return false;
    }
    if (filters?.mode) {
      if (!item.consultationModes.includes(filters.mode)) return false;
    }
    if (filters?.q) {
      const q = filters.q.toLowerCase();
      const blob = [
        item.name,
        item.headline,
        item.bio,
        item.qualifications,
        item.locality ?? "",
        ...item.categories.map((c) => `${c.categoryName} ${c.subcategoryName ?? ""}`),
        ...item.skills.map((s) => s.name),
      ]
        .join(" ")
        .toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });
}

export function toMatchExpertInput(e: PublicExpertSummary): MatchExpertInput {
  return {
    id: e.id,
    userId: e.userId,
    name: e.name,
    headline: e.headline,
    bio: e.bio,
    city: e.city,
    locality: e.locality,
    yearsExperience: e.yearsExperience,
    consultationFee: 0,
    pricingModel: "PLATFORM_FEE",
    consultationModes: e.consultationModes,
    availabilityStatus: e.availabilityStatus,
    responseRatePct: e.responseRatePct || 85,
    avgResponseHours: e.avgResponseHours || 12,
    verificationStatus: e.verificationStatus,
    verificationScope: e.verificationScope,
    categories: e.categories,
    skills: e.skills,
    serviceAreas: e.serviceAreas,
    avgRating: e.avgRating,
    reviewCount: e.reviewCount,
  };
}
