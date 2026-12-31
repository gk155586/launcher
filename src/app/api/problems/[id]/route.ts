import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseStringArray } from "@/lib/constants";
import { buildWhatsAppUrl, signFileUrl } from "@/lib/security";
import { fetchExpertsForDirectory, toMatchExpertInput } from "@/lib/experts-query";
import { rankExpertsForProblem } from "@/lib/matching";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to view this problem." }, { status: 401 });
    }

    const problem = await prisma.problem.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            businessName: true,
            businessType: true,
            city: true,
            locality: true,
            whatsappNumber: true,
          },
        },
        category: true,
        subcategory: true,
        attachments: true,
        invites: {
          include: {
            expert: {
              include: {
                user: { select: { name: true, locality: true, whatsappNumber: true } },
              },
            },
          },
        },
        proposals: {
          orderBy: { createdAt: "desc" },
          include: {
            expert: {
              include: {
                user: { select: { id: true, name: true, locality: true, whatsappNumber: true } },
              },
            },
          },
        },
        consultations: {
          orderBy: { scheduledFor: "desc" },
          include: {
            expert: {
              include: {
                user: { select: { name: true, whatsappNumber: true } },
              },
            },
            payment: true,
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            sender: { select: { id: true, name: true, role: true } },
          },
        },
        reviews: true,
      },
    });

    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    const isOwner = problem.userId === user.id;
    const isAdmin = user.role === "ADMIN";
    const isInvitedExpert =
      user.expertProfileId !== null &&
      problem.invites.some((i) => i.expertId === user.expertProfileId);
    const hasProposal =
      user.expertProfileId !== null &&
      problem.proposals.some((p) => p.expertId === user.expertProfileId);
    const isRelatedCategoryExpert =
      user.role === "EXPERT" && problem.confidentiality === "PUBLIC";

    if (!isOwner && !isAdmin && !isInvitedExpert && !hasProposal && !isRelatedCategoryExpert) {
      return NextResponse.json(
        { error: "This is a private problem request. Access is restricted to invited experts and the coordinator." },
        { status: 403 }
      );
    }

    const requiredSkills = parseStringArray(problem.requiredSkillsJson);

    // Compute smart matches for Owner & Admin
    let matches: Array<{
      expert: ReturnType<typeof Object>;
      score: number;
      breakdown: Record<string, number>;
      matchedSkills: string[];
      reasons: string[];
    }> = [];

    if (isOwner || isAdmin) {
      const experts = await fetchExpertsForDirectory({ verifiedOnly: false });
      const ranked = rankExpertsForProblem(
        {
          title: problem.title,
          description: problem.description,
          categoryId: problem.categoryId,
          categoryName: problem.category.name,
          subcategoryId: problem.subcategoryId,
          subcategoryName: problem.subcategory?.name ?? null,
          requiredSkills,
          locationCity: problem.locationCity,
          locality: problem.locality,
          modePreference: problem.modePreference,
        },
        experts.map(toMatchExpertInput)
      );

      matches = ranked.slice(0, 6).map((item) => {
        const full = experts.find((e) => e.id === item.expert.id)!;
        return {
          expert: full,
          score: item.match.totalScore,
          breakdown: {
            C: item.match.categoryScore,
            S: item.match.skillScore,
            L: item.match.locationScore,
            E: item.match.experienceScore,
            A: item.match.availabilityScore,
          },
          matchedSkills: item.match.matchedSkills,
          reasons: item.match.reasons,
        };
      });
    }

    // Filter proposals if viewer is an expert (experts only see their own proposal)
    const visibleProposals =
      isOwner || isAdmin
        ? problem.proposals.map((pr) => ({
            ...pr,
            expertWhatsappUrl:
              pr.status === "ACCEPTED" && pr.expert.whatsappConsent
                ? buildWhatsAppUrl(
                    pr.expert.user.whatsappNumber,
                    `Namaste ${pr.expert.user.name}, following up on Launcher problem "${problem.title}".`
                  )
                : null,
          }))
        : problem.proposals.filter((pr) => pr.expertId === user.expertProfileId);

    return NextResponse.json({
      problem: {
        ...problem,
        requiredSkills,
        attachments: problem.attachments.map((a) => ({
          ...a,
          signedUrl: signFileUrl(a.storedKey),
        })),
        proposals: visibleProposals,
      },
      matches,
      permissions: {
        isOwner,
        isAdmin,
        isInvitedExpert,
        canSubmitProposal:
          user.role === "EXPERT" &&
          user.expertProfileId !== null &&
          !problem.proposals.some((p) => p.expertId === user.expertProfileId) &&
          ["OPEN", "MATCHED"].includes(problem.status),
      },
    });
  } catch (err) {
    console.error("Problem detail GET error:", err);
    return NextResponse.json(
      { error: "Unable to load problem details." },
      { status: 500 }
    );
  }
}
