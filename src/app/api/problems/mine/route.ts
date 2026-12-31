import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { parseStringArray } from "@/lib/constants";

export async function GET() {
  try {
    const user = await requireUser();

    if (user.role === "ADMIN") {
      const problems = await prisma.problem.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, businessName: true, city: true, locality: true } },
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true } },
          _count: { select: { proposals: true, invites: true, messages: true } },
        },
      });
      return NextResponse.json({
        problems: problems.map((p) => ({
          ...p,
          requiredSkills: parseStringArray(p.requiredSkillsJson),
        })),
      });
    }

    if (user.role === "EXPERT" && user.expertProfileId) {
      const expertCategories = await prisma.expertCategory.findMany({
        where: { expertId: user.expertProfileId },
        select: { categoryId: true },
      });
      const catIds = expertCategories.map((c) => c.categoryId);

      const problems = await prisma.problem.findMany({
        where: {
          OR: [
            { userId: user.id },
            { invites: { some: { expertId: user.expertProfileId } } },
            { proposals: { some: { expertId: user.expertProfileId } } },
            {
              AND: [
                { status: { in: ["OPEN", "MATCHED"] } },
                { confidentiality: "PUBLIC" },
                ...(catIds.length > 0 ? [{ categoryId: { in: catIds } }] : []),
              ],
            },
          ],
        },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, businessName: true, city: true, locality: true } },
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true } },
          invites: {
            where: { expertId: user.expertProfileId },
            select: { status: true },
          },
          proposals: {
            where: { expertId: user.expertProfileId },
            select: { id: true, status: true, proposedFee: true },
          },
          _count: { select: { proposals: true, messages: true } },
        },
      });

      return NextResponse.json({
        problems: problems.map((p) => ({
          ...p,
          requiredSkills: parseStringArray(p.requiredSkillsJson),
        })),
      });
    }

    const problems = await prisma.problem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true } },
        proposals: {
          include: {
            expert: {
              include: { user: { select: { name: true } } },
            },
          },
        },
        invites: {
          include: {
            expert: { include: { user: { select: { name: true } } } },
          },
        },
        _count: { select: { proposals: true, messages: true, consultations: true } },
      },
    });

    return NextResponse.json({
      problems: problems.map((p) => ({
        ...p,
        requiredSkills: parseStringArray(p.requiredSkillsJson),
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Problems mine GET error:", err);
    return NextResponse.json(
      { error: "Unable to load problems." },
      { status: 500 }
    );
  }
}
