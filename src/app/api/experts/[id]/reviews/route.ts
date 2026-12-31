import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const reviews = await prisma.review.findMany({
      where: {
        expertId: id,
        isModeratedHidden: false,
      },
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { name: true, businessName: true, city: true },
        },
        problem: {
          select: { title: true },
        },
      },
    });

    return NextResponse.json({ reviews });
  } catch (err) {
    console.error("Expert reviews GET error:", err);
    return NextResponse.json(
      { error: "Unable to load reviews." },
      { status: 500 }
    );
  }
}
