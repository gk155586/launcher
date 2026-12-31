import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  MapPin,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Star,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { CATEGORY_IMAGES, parseCsvModes } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/security";
import { VerificationBadge } from "@/components/VerificationBadge";
import ExpertDetailActions from "@/components/ExpertDetailActions";

export const dynamic = "force-dynamic";

export default async function ExpertProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [expert, currentUser, setting] = await Promise.all([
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
        categories: { include: { category: true, subcategory: true } },
        skills: { include: { skill: true } },
        serviceAreas: true,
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
        reviews: {
          where: { isModeratedHidden: false },
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { name: true, businessName: true, city: true } },
            problem: { select: { title: true } },
          },
        },
      },
    }),
    getCurrentUser(),
    getPlatformSetting(),
  ]);

  if (!expert || !expert.user.isActive) {
    notFound();
  }

  const unlockRecord = currentUser
    ? await prisma.contactUnlock.findUnique({
        where: {
          userId_expertId: {
            userId: currentUser.id,
            expertId: expert.id,
          },
        },
      })
    : null;

  const contactUnlocked =
    currentUser?.role === "ADMIN" ||
    currentUser?.id === expert.userId ||
    unlockRecord?.status === "PAID";

  const userProblems = currentUser
    ? await prisma.problem.findMany({
        where: {
          userId: currentUser.id,
          status: { in: ["OPEN", "MATCHED"] },
        },
        select: { id: true, title: true },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const modes = parseCsvModes(expert.consultationModes);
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
  const problemsSolvedCount = solvedKeys.size;

  const sectorDisclaimers = expert.categories
    .map((c) => c.category.disclaimer)
    .filter((d): d is string => Boolean(d));

  const primaryCatSlug = expert.categories[0]?.category.slug || "business-startup";
  const coverImg = CATEGORY_IMAGES[primaryCatSlug] || "/images/hero-collaboration.jpg";
  const initials = expert.user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/experts"
        className="btn-kinetic inline-flex items-center gap-1.5 rounded-xl border border-[#e4ddd1] bg-white px-3.5 py-2 text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All Experts</span>
      </Link>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* VISUAL HERO PROFILE CARD */}
          <div className="surface-card overflow-hidden">
            <div className="relative h-40 sm:h-48 overflow-hidden">
              <img
                src={coverImg}
                alt={expert.categories[0]?.category.name || expert.user.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#13202e]/90 via-[#13202e]/35 to-transparent" />

              <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#13202e]/85 backdrop-blur px-3 py-1 text-xs font-bold text-white">
                  {expert.categories.map((c) => c.category.name).join(" • ")}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur ${
                    expert.availabilityStatus === "AVAILABLE"
                      ? "bg-emerald-950/85 text-emerald-300"
                      : "bg-amber-950/85 text-amber-300"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      expert.availabilityStatus === "AVAILABLE"
                        ? "bg-emerald-400"
                        : "bg-amber-400"
                    }`}
                  />
                  {expert.availabilityStatus === "AVAILABLE" ? "Available" : expert.availabilityStatus}
                </span>
              </div>
            </div>

            <div className="px-6 py-6 sm:px-8 sm:py-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#13202e] to-[#263d55] text-lg font-extrabold text-white shadow-md">
                    {initials || "EX"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="animate-text-rise font-display text-2xl sm:text-3xl font-bold text-[#13202e]">
                        {expert.user.name}
                      </h1>
                      {expert.verificationStatus === "VERIFIED" && (
                        <BadgeCheck className="h-5 w-5 shrink-0 text-[#0f6d52]" />
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#5e6a78] flex items-center gap-1.5 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#c85a17]" />
                      <span>{expert.user.locality || expert.user.city}, {expert.user.city}</span>
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 border border-amber-200">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {reviewCount > 0 ? `${avgRating} (${reviewCount})` : "New Profile"}
                </span>
              </div>

              <p className="mt-4 text-base sm:text-lg font-bold text-[#13202e] leading-snug">
                {expert.headline}
              </p>

              {/* 4 COMPACT VISUAL METRIC TILES */}
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-center">
                  <div className="text-[11px] font-semibold uppercase text-[#5e6a78]">Experience</div>
                  <div className="mt-0.5 font-heading text-xl font-extrabold text-[#13202e]">
                    {expert.yearsExperience}+ yrs
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-center">
                  <div className="text-[11px] font-semibold uppercase text-[#5e6a78]">Solved</div>
                  <div className="mt-0.5 font-heading text-xl font-extrabold text-[#0f6d52]">
                    {problemsSolvedCount}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-center">
                  <div className="text-[11px] font-semibold uppercase text-[#5e6a78]">Rating</div>
                  <div className="mt-0.5 font-heading text-xl font-extrabold text-amber-700">
                    {reviewCount > 0 ? `${avgRating}/5` : "New"}
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
                  <div className="text-[11px] font-semibold uppercase text-[#0f6d52]">Expert Fee</div>
                  <div className="mt-0.5 font-heading text-xl font-extrabold text-[#0f6d52]">₹0</div>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[#4a5565]">
                {expert.bio}
              </p>

              {/* CONCISE 2-CARD HIGHLIGHTS */}
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4]/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5e6a78]">
                      <Award className="h-4 w-4 text-[#c85a17]" />
                      <span>Credentials</span>
                    </h2>
                    <VerificationBadge
                      status={expert.verificationStatus}
                      scope={expert.verificationScope}
                      compact
                    />
                  </div>
                  <p className="text-sm font-bold text-[#13202e]">
                    {expert.qualifications}
                  </p>
                  {expert.licences && (
                    <p className="text-xs text-[#5e6a78]">
                      Licence: {expert.licences}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4]/70 p-4 space-y-2.5">
                  <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5e6a78]">
                    <Briefcase className="h-4 w-4 text-[#0f6d52]" />
                    <span>Areas &amp; Modes</span>
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {expert.serviceAreas.map((a) => (
                      <span
                        key={a.id}
                        className="rounded-lg bg-white border border-[#e4ddd1] px-2.5 py-0.5 text-xs font-semibold text-[#13202e]"
                      >
                        {a.locality}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-[#4a5565]">
                    {modes.join(" • ").replace("_", "-")}
                  </p>
                </div>
              </div>

              {expert.skills.length > 0 && (
                <div className="mt-5 space-y-2">
                  <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5e6a78]">
                    <Sparkles className="h-3.5 w-3.5 text-[#c85a17]" />
                    <span>Skills</span>
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {expert.skills.map((s) => (
                      <span
                        key={s.id}
                        className="rounded-xl border border-[#e4ddd1] bg-[#f2ebe0]/65 px-3 py-1 text-xs font-bold text-[#13202e]"
                      >
                        {s.skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {expert.portfolioSummary && (
                <div className="mt-4 rounded-2xl bg-[#f2ebe0]/50 border border-[#e4ddd1] p-4 text-xs leading-relaxed text-[#4a5565]">
                  <strong className="text-[#13202e]">Work Highlights:</strong> {expert.portfolioSummary}
                </div>
              )}

              {sectorDisclaimers.length > 0 && (
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{sectorDisclaimers[0]}</span>
                </div>
              )}
            </div>
          </div>

          {/* COMPACT CLIENT REVIEWS */}
          <div className="surface-card p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#13202e]">
              <MessageSquare className="h-4 w-4 text-[#c85a17]" />
              <span>Verified Reviews ({reviewCount})</span>
            </h2>

            {expert.reviews.length === 0 ? (
              <p className="mt-2 text-xs text-[#5e6a78]">
                No client reviews yet—unlock and complete a session to leave the first verified review.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {expert.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#13202e] truncate">
                        {rev.title}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-xs text-[#4a5565] line-clamp-3">{rev.comment}</p>
                    <div className="text-[11px] text-[#5e6a78] font-medium">
                      — {rev.user.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CONTACT UNLOCK SIDEBAR */}
        <div className="lg:col-span-4">
          <div className="sticky top-24">
            <ExpertDetailActions
              expertId={expert.id}
              expertName={expert.user.name}
              platformConnectionFee={setting.platformConnectionFee}
              contactUnlocked={contactUnlocked}
              contactPhone={contactUnlocked ? expert.user.phone : null}
              contactEmail={contactUnlocked ? expert.user.email : null}
              whatsappUrl={
                contactUnlocked
                  ? buildWhatsAppUrl(
                      expert.user.whatsappNumber || expert.user.phone,
                      `Namaste ${expert.user.name}, I unlocked your contact on Launcher.`
                    )
                  : null
              }
              supportedModes={modes}
              isSignedIn={Boolean(currentUser)}
              userProblems={userProblems}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
