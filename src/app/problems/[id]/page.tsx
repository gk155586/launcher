import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { parseStringArray } from "@/lib/constants";
import { buildWhatsAppUrl, signFileUrl } from "@/lib/security";
import { fetchExpertsForDirectory, toMatchExpertInput } from "@/lib/experts-query";
import { rankExpertsForProblem } from "@/lib/matching";
import ProblemWorkspaceClient from "@/components/ProblemWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/auth/login?next=/problems/${id}`);
  }

  const [problem, setting, userUnlocks] = await Promise.all([
    prisma.problem.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, businessName: true, locality: true },
        },
        category: true,
        subcategory: true,
        attachments: true,
        invites: {
          include: {
            expert: {
              include: { user: { select: { name: true, locality: true } } },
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
            expert: { include: { user: { select: { name: true } } } },
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          include: { sender: { select: { id: true, name: true, role: true } } },
        },
      },
    }),
    getPlatformSetting(),
    prisma.contactUnlock.findMany({
      where: { userId: user.id, status: "PAID" },
      select: { expertId: true },
    }),
  ]);

  if (!problem) {
    notFound();
  }

  const isOwner = problem.userId === user.id;
  const isAdmin = user.role === "ADMIN";
  const isInvitedExpert =
    user.expertProfileId !== null &&
    problem.invites.some((i) => i.expertId === user.expertProfileId);
  const hasProposal =
    user.expertProfileId !== null &&
    problem.proposals.some((p) => p.expertId === user.expertProfileId);
  const isPublicExpert = user.role === "EXPERT" && problem.confidentiality === "PUBLIC";

  if (!isOwner && !isAdmin && !isInvitedExpert && !hasProposal && !isPublicExpert) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#13202e]">
          Private Request Restricted
        </h1>
        <p className="text-sm text-[#4a5565]">
          This problem request is marked private and is visible only to the owner, invited experts, and the coordinator.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl bg-[#13202e] px-4 py-2 text-xs font-semibold text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  const unlockedSet = new Set(userUnlocks.map((u) => u.expertId));
  const requiredSkills = parseStringArray(problem.requiredSkillsJson);

  let matches: Array<{
    expert: {
      id: string;
      name: string;
      headline: string;
      locality: string | null;
      verificationStatus: string;
      availabilityStatus: string;
      avgRating: number;
      reviewCount: number;
      problemsSolvedCount: number;
    };
    score: number;
    breakdown: { C: number; S: number; L: number; E: number; A: number };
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

    matches = ranked.slice(0, 5).map((r) => {
      const full = experts.find((e) => e.id === r.expert.id)!;
      return {
        expert: {
          id: full.id,
          name: full.name,
          headline: full.headline,
          locality: full.locality,
          verificationStatus: full.verificationStatus,
          availabilityStatus: full.availabilityStatus,
          avgRating: full.avgRating,
          reviewCount: full.reviewCount,
          problemsSolvedCount: full.problemsSolvedCount,
        },
        score: r.match.totalScore,
        breakdown: {
          C: r.match.categoryScore,
          S: r.match.skillScore,
          L: r.match.locationScore,
          E: r.match.experienceScore,
          A: r.match.availabilityScore,
        },
        reasons: r.match.reasons,
      };
    });
  }

  const serializedProblem = {
    ...problem,
    requiredSkills,
    attachments: problem.attachments.map((a) => ({
      id: a.id,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      signedUrl: signFileUrl(a.storedKey),
    })),
    proposals: (isOwner || isAdmin
      ? problem.proposals
      : problem.proposals.filter((p) => p.expertId === user.expertProfileId)
    ).map((pr) => ({
      ...pr,
      expertWhatsappUrl:
        unlockedSet.has(pr.expert.id) && pr.expert.whatsappConsent
          ? buildWhatsAppUrl(
              pr.expert.user.whatsappNumber,
              `Namaste ${pr.expert.user.name}, following up on Launcher request "${problem.title}".`
            )
          : null,
    })),
    consultations: problem.consultations.map((c) => ({
      ...c,
      scheduledFor: c.scheduledFor.toISOString(),
    })),
    messages: problem.messages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
  };

  const backHref =
    user.role === "ADMIN"
      ? "/admin"
      : user.role === "EXPERT"
        ? "/expert-desk"
        : "/user-desk";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4a5565] hover:text-[#13202e] mb-5"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Desk</span>
      </Link>

      <ProblemWorkspaceClient
        platformConnectionFee={setting.platformConnectionFee}
        unlockedExpertIds={Array.from(unlockedSet)}
        problem={serializedProblem}
        matches={matches}
        permissions={{
          isOwner,
          isAdmin,
          canSubmitProposal:
            user.role === "EXPERT" &&
            user.expertProfileId !== null &&
            !isOwner &&
            ["OPEN", "MATCHED"].includes(problem.status),
        }}
      />
    </div>
  );
}
