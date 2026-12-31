import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  MapPin,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { PROBLEM_STATUS_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function IndividualUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [profileUser, viewer] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        role: true,
        businessName: true,
        businessType: true,
        city: true,
        locality: true,
        createdAt: true,
        isActive: true,
        problems: {
          where: { confidentiality: "PUBLIC" },
          orderBy: { createdAt: "desc" },
          include: {
            category: { select: { name: true } },
            _count: { select: { proposals: true } },
          },
        },
        _count: {
          select: {
            contactUnlocksMade: true,
            consultationsAsUser: true,
          },
        },
        reviewsWritten: {
          where: { isModeratedHidden: false },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            expert: { include: { user: { select: { name: true } } } },
          },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!profileUser || !profileUser.isActive || profileUser.role === "ADMIN") {
    notFound();
  }

  const isSelf = viewer?.id === profileUser.id;
  const displayName = profileUser.businessName || profileUser.name;
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="btn-kinetic inline-flex items-center gap-1.5 rounded-xl border border-[#e4ddd1] bg-white px-3.5 py-2 text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Home</span>
        </Link>
        {isSelf && (
          <Link
            href="/user-desk"
            className="btn-kinetic rounded-xl bg-[#c85a17] px-4 py-2 text-xs font-bold text-white hover:bg-[#a94910]"
          >
            Open My User Desk →
          </Link>
        )}
      </div>

      {/* VISUAL FOUNDER / BUSINESS PROFILE CARD */}
      <div className="surface-card overflow-hidden">
        <div className="relative h-36 sm:h-44 overflow-hidden">
          <img
            src="/images/hero-collaboration.jpg"
            alt={displayName}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#13202e]/90 via-[#13202e]/30 to-transparent" />
          <div className="absolute top-3.5 right-4">
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#13202e]">
              Joined{" "}
              {new Date(profileUser.createdAt).toLocaleDateString("en-IN", {
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        <div className="px-6 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c85a17] to-[#9c420e] text-lg font-extrabold text-white shadow-md">
                {initials || "FD"}
              </div>
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[11px] font-bold text-[#c85a17]">
                  Nanded Founder
                </span>
                <h1 className="animate-text-rise font-display text-2xl sm:text-3xl font-bold text-[#13202e] mt-1">
                  {displayName}
                </h1>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#4a5565]">
            <span className="font-bold text-[#13202e]">{profileUser.name}</span>
            {profileUser.businessType && (
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-4 w-4 text-[#c85a17]" />
                {profileUser.businessType}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-[#0f6d52]" />
              {profileUser.locality || profileUser.city}, {profileUser.city}
            </span>
          </div>

          {/* 3 COMPACT STAT TILES */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase text-[#5e6a78]">Public Posts</div>
              <div className="mt-0.5 font-heading text-xl font-extrabold text-[#13202e]">
                {profileUser.problems.length}
              </div>
            </div>
            <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase text-[#5e6a78]">Expert Connects</div>
              <div className="mt-0.5 font-heading text-xl font-extrabold text-[#c85a17]">
                {profileUser._count.contactUnlocksMade}
              </div>
            </div>
            <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase text-[#5e6a78]">Reviews Given</div>
              <div className="mt-0.5 font-heading text-xl font-extrabold text-[#0f6d52]">
                {profileUser.reviewsWritten.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* OPEN PUBLIC PROBLEMS FROM THIS USER */}
      <div className="space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#13202e]">
          Public Requests ({profileUser.problems.length})
        </h2>

        {profileUser.problems.length === 0 ? (
          <div className="surface-card p-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5e6a78]">
            <span>No public problem requests posted yet.</span>
            {isSelf && (
              <Link
                href="/submit-problem"
                className="btn-kinetic rounded-xl bg-[#c85a17] px-4 py-2 font-bold text-white"
              >
                + Submit a Problem
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {profileUser.problems.map((p) => (
              <Link
                key={p.id}
                href={`/problems/${p.id}`}
                className="surface-card p-5 hover:border-[#c85a17] hover:-translate-y-1 transition-all space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full bg-[#f2ebe0] px-2.5 py-0.5 font-bold text-[#9c420e]">
                    {p.category.name}
                  </span>
                  <span className="font-semibold text-[#0f6d52]">
                    {PROBLEM_STATUS_LABELS[p.status] || p.status}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#13202e] flex items-start gap-2">
                  <FileText className="mt-1 h-4 w-4 shrink-0 text-[#c85a17]" />
                  <span>{p.title}</span>
                </h3>
                <p className="text-xs text-[#5e6a78]">
                  {p._count.proposals} replies • {p.locality || p.locationCity}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* VERIFIED REVIEWS GIVEN */}
      {profileUser.reviewsWritten.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-[#13202e]">
            Reviews Given ({profileUser.reviewsWritten.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {profileUser.reviewsWritten.map((rev) => (
              <div key={rev.id} className="surface-card p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0f6d52]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {rev.rating}/5 • {rev.expert.user.name}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#13202e]">{rev.title}</div>
                <p className="text-xs text-[#4a5565] line-clamp-2">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
