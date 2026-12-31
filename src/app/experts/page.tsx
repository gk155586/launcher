import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { fetchExpertsForDirectory } from "@/lib/experts-query";
import { formatINR } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/security";
import ExpertDirectoryClient from "@/components/ExpertDirectoryClient";
import { Reveal } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export default async function ExpertsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; locality?: string }>;
}) {
  const sp = await searchParams;
  const [experts, categories, setting, user] = await Promise.all([
    fetchExpertsForDirectory({ verifiedOnly: false }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    getPlatformSetting(),
    getCurrentUser(),
  ]);

  const userUnlocks = user
    ? await prisma.contactUnlock.findMany({
        where: { userId: user.id, status: "PAID" },
        select: {
          expertId: true,
          invoiceNumber: true,
          expert: {
            select: {
              user: {
                select: {
                  name: true,
                  phone: true,
                  whatsappNumber: true,
                  email: true,
                },
              },
            },
          },
        },
      })
    : [];

  const unlockedContacts: Record<
    string,
    { phone: string | null; email: string; whatsappUrl: string | null; invoiceNumber: string }
  > = {};

  for (const unlock of userUnlocks) {
    unlockedContacts[unlock.expertId] = {
      phone: unlock.expert.user.phone,
      email: unlock.expert.user.email,
      whatsappUrl: buildWhatsAppUrl(
        unlock.expert.user.whatsappNumber || unlock.expert.user.phone,
        `Namaste ${unlock.expert.user.name}, I found your verified profile on Launcher.`
      ),
      invoiceNumber: unlock.invoiceNumber,
    };
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* CLEAN COMPACT HERO HEADER */}
      <Reveal className="flex flex-col gap-4 border-b border-[#e4ddd1] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-[#0f6d52]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{experts.length} Verified Nanded Specialists • ₹0 Expert Fee</span>
          </span>
          <h1 className="animate-text-rise font-display text-3xl sm:text-4xl font-bold text-[#13202e]">
            Find{" "}
            <span className="relative inline-block text-[#c85a17]">
              Local Experts
              <span className="animate-underline-stretch absolute left-0 -bottom-1 h-1.5 rounded-full bg-[#c85a17]/35" />
            </span>
          </h1>
          <p className="text-sm sm:text-base text-[#4a5565]">
            Compare specialists freely. Pay a single{" "}
            <strong className="text-[#c85a17]">
              {formatINR(setting.platformConnectionFee)} platform fee
            </strong>{" "}
            only when you unlock someone’s phone &amp; WhatsApp.
          </p>
        </div>

        <Link
          href="/submit-problem"
          className="btn-kinetic shrink-0 rounded-xl bg-[#13202e] px-5 py-3 text-xs font-bold text-white hover:bg-[#c85a17]"
        >
          Submit a Problem →
        </Link>
      </Reveal>

      <ExpertDirectoryClient
        initialExperts={experts}
        categories={categories}
        platformConnectionFee={setting.platformConnectionFee}
        isSignedIn={Boolean(user)}
        unlockedExpertIds={userUnlocks.map((u) => u.expertId)}
        unlockedContacts={unlockedContacts}
        initialCategory={sp.category || ""}
        initialLocality={sp.locality || ""}
      />
    </div>
  );
}
