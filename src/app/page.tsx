import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calculator,
  Cpu,
  Factory,
  HeartPulse,
  Laptop,
  Lock,
  MapPin,
  Scale,
  Sprout,
  TrendingUp,
  Utensils,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlatformSetting } from "@/lib/platform";
import { fetchExpertsForDirectory } from "@/lib/experts-query";
import { formatINR } from "@/lib/constants";
import ProblemAssistantWidget from "@/components/ProblemAssistantWidget";
import { AnimatedNumber, Reveal } from "@/components/MotionPrimitives";
import NandedHubMap from "@/components/NandedHubMap";

export const dynamic = "force-dynamic";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  laptop: Laptop,
  cpu: Cpu,
  scale: Scale,
  calculator: Calculator,
  utensils: Utensils,
  "heart-pulse": HeartPulse,
  factory: Factory,
  sprout: Sprout,
  "building-2": Building2,
  "trending-up": TrendingUp,
};

const FIELD_STORIES = [
  {
    area: "Vazirabad",
    title: "Opening a restaurant without licensing delays",
    note: "From kitchen exhaust sizing to FSSAI registration and GST billing—coordinating setup cleanly from day one.",
    image: "/images/restaurant-setup-story.jpg",
    slug: "hospitality",
  },
  {
    area: "MIDC Area Nanded",
    title: "When a packaging or dal mill line slows down",
    note: "Get on-site mechanical, sealing, and PLC troubleshooting instead of waiting days for outstation service.",
    image: "/images/story-factory-machine.jpg",
    slug: "manufacturing",
  },
  {
    area: "Vishnupuri",
    title: "Solar drip valves & moisture control",
    note: "Field-tested advice on pressure hydraulics, crop irrigation timers, and cold-storage sizing.",
    image: "/images/agri-iot-story.jpg",
    slug: "agriculture",
  },
  {
    area: "Itwara Market",
    title: "Moving shop inventory off paper ledgers",
    note: "Practical barcode billing and TallyPrime integration tailored to wholesale and retail counters.",
    image: "/images/story-software-shop.jpg",
    slug: "it-technology",
  },
  {
    area: "Peer Burhan Nagar",
    title: "Clinic patient flow & compliance checklists",
    note: "Smooth OPD scheduling, diagnostic lab workflows, and clear NABH documentation guidance.",
    image: "/images/story-clinic-setup.jpg",
    slug: "healthcare",
  },
];

export default async function HomePage() {
  const [categories, experts, setting, stats] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        _count: { select: { experts: true } },
      },
    }),
    fetchExpertsForDirectory({ verifiedOnly: true }),
    getPlatformSetting(),
    Promise.all([
      prisma.expertProfile.count({ where: { verificationStatus: "VERIFIED" } }),
      prisma.problem.count(),
      prisma.consultation.count({ where: { status: "COMPLETED" } }),
    ]),
  ]);

  const [verifiedCount, problemCount, completedCount] = stats;

  return (
    <div className="pb-20">
      {/* 1. ARCHITECTURAL EDITORIAL HERO */}
      <section className="border-b border-[#13202e]/12 bg-[#faf8f4]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#5e6a78]">
                Nanded, Maharashtra &nbsp;·&nbsp; Vazirabad to MIDC
              </p>

              <h1 className="animate-text-rise font-display text-4xl font-bold text-[#13202e] sm:text-5xl lg:text-[56px] leading-[1.06]">
                Real help in Nanded,{" "}
                <span className="relative inline-block text-[#c85a17]">
                  from people who’ve done it
                  <span className="animate-underline-stretch absolute left-0 -bottom-1.5 h-1 rounded-full bg-[#c85a17]/35" />
                </span>
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-[#4a5565] max-w-xl">
                When a shop needs GST billing sorted, a restaurant awaits FSSAI approval, or machinery stops in MIDC, you shouldn’t chase ten unverified phone numbers. Write what needs solving, check credentials, and talk directly.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/submit-problem"
                  className="btn-kinetic inline-flex items-center gap-2 rounded-xl bg-[#c85a17] px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm hover:bg-[#a94910]"
                >
                  <span>Post Your Problem</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/experts"
                  className="btn-kinetic inline-flex items-center gap-2 rounded-xl border border-[#13202e]/25 bg-white px-6 py-3.5 text-sm sm:text-base font-bold text-[#13202e] hover:border-[#13202e]"
                >
                  <span>Browse Specialists</span>
                </Link>
              </div>

              {/* CLEAN RULED LEDGER METRICS */}
              <div className="grid grid-cols-3 gap-6 pt-5 max-w-lg">
                <div className="border-t-2 border-[#13202e] pt-3">
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold text-[#13202e]">
                    <AnimatedNumber value={verifiedCount} />
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#5e6a78]">
                    Checked Specialists
                  </div>
                </div>
                <div className="border-t-2 border-[#c85a17] pt-3">
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold text-[#c85a17]">
                    <AnimatedNumber value={problemCount} />
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#5e6a78]">
                    Live Requests
                  </div>
                </div>
                <div className="border-t-2 border-[#0f6d52] pt-3">
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold text-[#0f6d52]">
                    <AnimatedNumber value={completedCount} />
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#5e6a78]">
                    Sessions Completed
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={120} variant="scale" className="lg:col-span-6">
              <figure className="space-y-3">
                <div className="overflow-hidden rounded-3xl border border-[#e4ddd1] bg-white shadow-lg">
                  <img
                    src="/images/hero-collaboration.jpg"
                    alt="Nanded business owner and local specialist discussing practical plans"
                    className="w-full h-auto object-cover"
                  />
                </div>
                <figcaption className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#5e6a78]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#13202e]">
                    <Lock className="h-3.5 w-3.5 text-[#c85a17]" />
                    <span>Numbers stay locked until you connect</span>
                  </span>
                  <span>
                    Single {formatINR(setting.platformConnectionFee)} platform access • ₹0 specialist cut
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2. QUICK DESK MATCHING WIDGET */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14">
        <Reveal>
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#13202e]">
              Check who can help before submitting
            </h2>
            <p className="mt-1 text-sm text-[#4a5565]">
              Describe your task below to see matching Nanded fields and verified specialists right away.
            </p>
          </div>
          <ProblemAssistantWidget />
        </Reveal>
      </section>

      {/* 3. HIGH-CONTRAST EDITORIAL WORKFLOW STRIP */}
      <section id="how-it-works" className="bg-[#13202e] text-[#faf8f4] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                How Launcher works in plain terms
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#c6ced9]">
                No paid ads pushing rankings. No surprise advisory fees from the platform.
              </p>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
              <div className="border-t border-white/20 pt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-heading text-2xl font-extrabold text-amber-300">01</span>
                  <img
                    src="/images/step-1-describe.jpg"
                    alt="Explain your work clearly"
                    className="h-12 w-20 rounded-lg object-cover border border-white/15"
                  />
                </div>
                <h3 className="font-heading text-xl font-bold text-white">
                  Explain what got stuck
                </h3>
                <p className="text-sm leading-relaxed text-[#c6ced9]">
                  Write what happened in ordinary language—or attach bills, sketches, or machine photos privately inside your desk.
                </p>
              </div>

              <div className="border-t border-white/20 pt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-heading text-2xl font-extrabold text-amber-300">02</span>
                  <img
                    src="/images/step-2-match.jpg"
                    alt="Inspect verified qualifications"
                    className="h-12 w-20 rounded-lg object-cover border border-white/15"
                  />
                </div>
                <h3 className="font-heading text-xl font-bold text-white">
                  Check credentials first
                </h3>
                <p className="text-sm leading-relaxed text-[#c6ced9]">
                  Inspect each professional’s checked degree, Nanded service areas, years in practice, and solved work before paying anything.
                </p>
              </div>

              <div className="border-t border-white/20 pt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-heading text-2xl font-extrabold text-amber-300">03</span>
                  <img
                    src="/images/step-3-solve.jpg"
                    alt="Call or meet directly in Nanded"
                    className="h-12 w-20 rounded-lg object-cover border border-white/15"
                  />
                </div>
                <h3 className="font-heading text-xl font-bold text-white">
                  Unlock direct contact once
                </h3>
                <p className="text-sm leading-relaxed text-[#c6ced9]">
                  Pay a single{" "}
                  <strong className="text-white">
                    {formatINR(setting.platformConnectionFee)} platform fee
                  </strong>{" "}
                  to open phone, WhatsApp, and Gmail directly.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. FIELD NOTES FROM ACROSS NANDED */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <Reveal>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#13202e]/12 pb-5">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#13202e]">
                Where local owners actually use it
              </h2>
              <p className="mt-1 text-sm text-[#4a5565]">
                Practical bottlenecks solved around Nanded city and nearby industrial belts.
              </p>
            </div>
            <Link
              href="/submit-problem"
              className="text-sm font-bold text-[#c85a17] hover:underline shrink-0"
            >
              Post a different issue →
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FIELD_STORIES.map((story, idx) => (
            <Reveal
              key={story.title}
              delayMs={idx * 50}
              className={idx === 0 ? "lg:col-span-2" : ""}
            >
              <Link
                href={`/experts?category=${story.slug}`}
                className="surface-card overflow-hidden flex flex-col h-full group hover:border-[#c85a17]/75 hover:-translate-y-1 transition-all duration-300"
              >
                <div className={`overflow-hidden ${idx === 0 ? "h-60" : "h-48"}`}>
                  <img
                    src={story.image}
                    alt={story.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#c85a17] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{story.area}</span>
                    </div>
                    <h3 className="font-heading text-xl font-bold text-[#13202e]">
                      {story.title}
                    </h3>
                    <p className="text-sm text-[#4a5565] leading-relaxed">{story.note}</p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-[#13202e] group-hover:text-[#c85a17]">
                    <span>See specialists in this field</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* INTERACTIVE NANDED NEIGHBOURHOOD HUB MAP */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12">
        <Reveal>
          <NandedHubMap
            experts={experts}
            platformConnectionFee={setting.platformConnectionFee}
          />
        </Reveal>
      </section>

      {/* 5. RULED 10-FIELD PRACTICE INDEX */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Reveal>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
            <h2 className="font-display text-3xl font-bold text-[#13202e]">
              Directory by practice area
            </h2>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#c85a17] hover:underline"
            >
              <span>Inspect all subfields</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat, idx) => {
            const Icon = ICON_MAP[cat.icon] || Briefcase;
            return (
              <Reveal key={cat.id} delayMs={idx * 25}>
                <Link
                  href={`/experts?category=${cat.slug}`}
                  className="group block border-t border-[#13202e]/15 pt-4 hover:border-[#c85a17] transition-colors"
                >
                  <div className="flex items-center justify-between text-[#5e6a78] group-hover:text-[#c85a17] transition-colors">
                    <Icon className="h-4 w-4" />
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                  </div>
                  <h3 className="mt-3 font-heading text-base font-bold text-[#13202e] group-hover:text-[#c85a17] transition-colors">
                    {cat.name}
                  </h3>
                  <div className="mt-1 text-xs font-medium text-[#0f6d52]">
                    {cat._count.experts} verified
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 6. QUIET TRUST BAR & SOCIAL CONTACT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 space-y-12">
        {/* QUIET EDITORIAL TRUST BAR */}
        <Reveal>
          <div className="surface-card p-6 sm:p-10 bg-[#f2ebe0]/55 grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#e4ddd1]">
              <img
                src="/images/verified-trust.jpg"
                alt="Checked degrees and direct local consultation"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#13202e]">
                Checked degrees. Protected contacts. Zero platform cut on fees.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#4a5565]">
                Every specialist’s identity and qualification proof stays in a private review vault before listing. Browse freely and pay only the single{" "}
                <strong className="text-[#13202e]">
                  {formatINR(setting.platformConnectionFee)} platform access fee
                </strong>{" "}
                when you decide to speak directly.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/submit-problem"
                  className="btn-kinetic rounded-xl bg-[#c85a17] px-5 py-3 text-sm font-bold text-white hover:bg-[#a94910]"
                >
                  Post Your Problem
                </Link>
                <Link
                  href="/experts"
                  className="btn-kinetic rounded-xl border border-[#13202e] bg-white px-5 py-3 text-sm font-bold text-[#13202e] hover:bg-[#faf8f4]"
                >
                  Open Specialist Directory
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
        {/* QUIET CONTACT & SOCIAL ICONS AT END OF HOME PAGE */}
        <Reveal>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#13202e]/12 pt-8">
            <span className="text-sm font-semibold text-[#4a5565]">
              For more checkout or contact
            </span>

            <div className="flex items-center gap-3">
              <a
                href="mailto:founderlaunchpad.in@gmail.com"
                title="Gmail: founderlaunchpad.in@gmail.com"
                aria-label="Email founderlaunchpad.in@gmail.com"
                className="btn-kinetic inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e4ddd1] bg-white shadow-xs hover:border-[#c85a17]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L12 9.548l8.073-6.055C21.69 2.28 24 3.434 24 5.457z"
                  />
                </svg>
              </a>

              <a
                href="https://www.instagram.com/founders_launchpad?utm_source=qr&jplx=bDE1aTllazQ0Nzhp"
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram: @founders_launchpad"
                aria-label="Instagram: @founders_launchpad"
                className="btn-kinetic inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e4ddd1] bg-white shadow-xs hover:border-[#E1306C]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="ig-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#F58529" />
                      <stop offset="50%" stopColor="#DD2A7B" />
                      <stop offset="100%" stopColor="#515BD4" />
                    </linearGradient>
                  </defs>
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="url(#ig-grad)" strokeWidth="2.2" />
                  <circle cx="12" cy="12" r="4.2" stroke="url(#ig-grad)" strokeWidth="2.2" />
                  <circle cx="17.5" cy="6.5" r="1.3" fill="url(#ig-grad)" />
                </svg>
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
