import { NextRequest, NextResponse } from "next/server";
import { fetchExpertsForDirectory } from "@/lib/experts-query";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const experts = await fetchExpertsForDirectory({
      q: sp.get("q") || undefined,
      categorySlug: sp.get("category") || undefined,
      locality: sp.get("locality") || undefined,
      mode: sp.get("mode") || undefined,
      verifiedOnly: sp.get("verifiedOnly") === "true",
    });

    return NextResponse.json({ experts });
  } catch (err) {
    console.error("Experts GET error:", err);
    return NextResponse.json(
      { error: "Unable to fetch experts." },
      { status: 500 }
    );
  }
}
