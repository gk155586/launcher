import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(300),
  subcategoryName: z.string().trim().min(2).max(80).optional(),
  categoryId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireUser(["ADMIN"]);
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.categoryId && d.subcategoryName) {
      const subSlug = d.subcategoryName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const sub = await prisma.subcategory.create({
        data: {
          categoryId: d.categoryId,
          name: d.subcategoryName,
          slug: subSlug,
        },
      });
      await recordAuditLog({
        actorId: admin.id,
        action: "SUBCATEGORY_CREATED",
        entityType: "Subcategory",
        entityId: sub.id,
      });
      return NextResponse.json({ subcategory: sub }, { status: 201 });
    }

    const slug = d.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const cat = await prisma.category.create({
      data: {
        name: d.name,
        slug,
        description: d.description,
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "CATEGORY_CREATED",
      entityType: "Category",
      entityId: cat.id,
    });

    return NextResponse.json({ category: cat }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to create category." }, { status: 500 });
  }
}
