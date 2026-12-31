import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        subcategories: {
          orderBy: { name: "asc" },
        },
        skills: {
          orderBy: { name: "asc" },
        },
        _count: {
          select: {
            experts: true,
            problems: true,
          },
        },
      },
    });

    return NextResponse.json({ categories });
  } catch (err) {
    console.error("Categories GET error:", err);
    return NextResponse.json(
      { error: "Unable to load categories." },
      { status: 500 }
    );
  }
}
