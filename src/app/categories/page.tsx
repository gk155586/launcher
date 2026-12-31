import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calculator,
  Cpu,
  Factory,
  HeartPulse,
  Laptop,
  Scale,
  ShieldAlert,
  Sprout,
  TrendingUp,
  Utensils,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CATEGORY_IMAGES } from "@/lib/constants";
import { Reveal } from "@/components/MotionPrimitives";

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

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      subcategories: { orderBy: { name: "asc" } },
      skills: { orderBy: { name: "asc" } },
      _count: { select: { experts: true, problems: true } },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Reveal className="flex flex-col gap-5 border-b border-[#13202e]/15 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-[#5e6a78]">
            Launcher Practice Directory
          </p>
          <h1 className="animate-text-rise font-display text-3xl sm:text-4xl font-bold text-[#13202e]">
            Browse{" "}
            <span className="relative inline-block text-[#c85a17]">
              Work Fields
              <span className="animate-underline-stretch absolute left-0 -bottom-1 h-1 rounded-full bg-[#c85a17]/35" />
            </span>
          </h1>
          <p className="text-base text-[#4a5565]">
            Open any domain below to inspect verified Nanded specialists or post what you need help with.
          </p>
        </div>
        <Link
          href="/submit-problem"
          className="btn-kinetic shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#c85a17] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#a94910]"
        >
          <span>Post a Problem</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Reveal>

      <div className="grid gap-6 md:grid-cols-2">
        {categories.map((cat, idx) => {
          const Icon = ICON_MAP[cat.icon] || Laptop;
          const imgSrc = CATEGORY_IMAGES[cat.slug] || "/images/hero-collaboration.jpg";
          return (
            <Reveal key={cat.id} delayMs={idx * 40}>
              <div className="surface-card overflow-hidden flex flex-col justify-between h-full group hover:border-[#c85a17] transition-colors">
                <div>
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={imgSrc}
                      alt={cat.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#13202e]/80 via-[#13202e]/20 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c85a17] text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h2 className="font-heading text-xl font-bold">{cat.name}</h2>
                      </div>
                      <span className="rounded-full bg-white/20 backdrop-blur px-3 py-1 text-xs font-bold">
                        {cat._count.experts} experts
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    <p className="text-sm text-[#4a5565]">{cat.description}</p>

                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#5e6a78]">
                        Areas Covered
                      </h3>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {cat.subcategories.map((sub) => (
                          <span
                            key={sub.id}
                            className="rounded-lg bg-[#faf8f4] border border-[#e4ddd1] px-2.5 py-1 text-xs font-semibold text-[#13202e]"
                          >
                            {sub.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    {cat.disclaimer && (
                      <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{cat.disclaimer}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/experts?category=${cat.slug}`}
                    className="btn-kinetic rounded-xl bg-[#13202e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#c85a17]"
                  >
                    Find {cat.name} Experts
                  </Link>
                  <Link
                    href={`/submit-problem?category=${cat.slug}`}
                    className="btn-kinetic rounded-xl border border-[#e4ddd1] bg-white px-4 py-2.5 text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
                  >
                    Submit Problem Here
                  </Link>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
