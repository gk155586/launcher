import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { analyzeProblemDescription } from "@/lib/assistant";
import { fetchExpertsForDirectory, toMatchExpertInput } from "@/lib/experts-query";
import { rankExpertsForProblem } from "@/lib/matching";
import { getPlatformSetting } from "@/lib/platform";

const analyzeSchema = z.object({
  description: z.string().trim().min(5, "Please describe your problem briefly.").max(3000),
  locality: z.string().trim().optional(),
  modePreference: z.enum(["ONLINE", "IN_PERSON", "HYBRID"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const [categories, setting, experts] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          subcategories: { select: { id: true, name: true, slug: true } },
          skills: { select: { name: true } },
        },
      }),
      getPlatformSetting(),
      fetchExpertsForDirectory({ verifiedOnly: true }),
    ]);

    const suggestion = analyzeProblemDescription(parsed.data.description, categories);
    if (!suggestion) {
      return NextResponse.json({
        suggestion: null,
        previewMatches: [],
        platformConnectionFee: setting.platformConnectionFee,
      });
    }

    const ranked = rankExpertsForProblem(
      {
        title: suggestion.suggestedTitle,
        description: parsed.data.description,
        categoryId: suggestion.categoryId,
        categoryName: suggestion.categoryName,
        subcategoryId: suggestion.subcategoryId,
        subcategoryName: suggestion.subcategoryName,
        requiredSkills: suggestion.extractedSkills,
        locationCity: "Nanded",
        locality: parsed.data.locality || null,
        modePreference: parsed.data.modePreference || suggestion.suggestedMode,
      },
      experts.map(toMatchExpertInput)
    );

    const previewMatches = ranked.slice(0, 3).map((item) => {
      const full = experts.find((e) => e.id === item.expert.id);
      return {
        expertId: item.expert.id,
        name: item.expert.name,
        headline: item.expert.headline,
        locality: item.expert.locality,
        verificationStatus: item.expert.verificationStatus,
        availabilityStatus: item.expert.availabilityStatus,
        avgRating: full?.avgRating ?? 0,
        reviewCount: full?.reviewCount ?? 0,
        problemsSolvedCount: full?.problemsSolvedCount ?? 0,
        score: item.match.totalScore,
        reasons: item.match.reasons,
      };
    });

    return NextResponse.json({
      suggestion,
      previewMatches,
      platformConnectionFee: setting.platformConnectionFee,
    });
  } catch (err) {
    console.error("Assistant analyze error:", err);
    return NextResponse.json(
      { error: "Unable to analyze description right now." },
      { status: 500 }
    );
  }
}
