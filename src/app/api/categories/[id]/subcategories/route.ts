import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const subcategories = await prisma.subcategory.findMany({
      where: { categoryId: id },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ subcategories });
  } catch (err) {
    console.error("Subcategories GET error:", err);
    return NextResponse.json(
      { error: "Unable to load subcategories." },
      { status: 500 }
    );
  }
}
