import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { formatINR } from "@/lib/constants";
import SubmitProblemForm from "@/components/SubmitProblemForm";
import { Reveal } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export default async function SubmitProblemPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const [categories, user, setting] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        subcategories: { orderBy: { name: "asc" } },
        skills: { orderBy: { name: "asc" } },
      },
    }),
    getCurrentUser(),
    getPlatformSetting(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Reveal className="border-b border-[#13202e]/15 pb-7">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-8 space-y-2.5 animate-text-rise">
            <p className="text-xs font-semibold text-[#5e6a78]">
              Private Desk Request • Free Submission
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#13202e]">
              Describe What You Need Solved
            </h1>
            <p className="text-base text-[#4a5565] max-w-2xl">
              Write down your situation clearly and attach photos or files if helpful. Specialists never charge a platform fee—unlocking direct contact is a single{" "}
              <strong className="text-[#c85a17]">
                {formatINR(setting.platformConnectionFee)} platform access fee
              </strong>
              .
            </p>
          </div>
          <div className="lg:col-span-4">
            <img
              src="/images/step-1-describe.jpg"
              alt="Write down your problem clearly"
              className="w-full h-40 rounded-2xl object-cover border border-[#e4ddd1]"
            />
          </div>
        </div>
      </Reveal>

      <SubmitProblemForm
        categories={categories}
        isSignedIn={Boolean(user)}
        initialCategorySlug={sp.category || ""}
      />
    </div>
  );
}
