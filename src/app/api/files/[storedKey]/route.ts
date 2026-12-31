import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { readPrivateFile, verifyFileSignature } from "@/lib/security";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ storedKey: string }> }
) {
  try {
    const { storedKey } = await context.params;
    const exp = req.nextUrl.searchParams.get("exp");
    const sig = req.nextUrl.searchParams.get("sig");

    if (!verifyFileSignature(storedKey, exp, sig)) {
      return NextResponse.json(
        { error: "Signed file URL is invalid or expired." },
        { status: 403 }
      );
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required to access files." }, { status: 401 });
    }

    // Check authorization against Attachment or VerificationDocument
    const attachment = await prisma.attachment.findFirst({
      where: { storedKey },
      include: {
        problem: {
          include: {
            invites: true,
            proposals: true,
          },
        },
      },
    });

    let mimeType = "application/octet-stream";
    let downloadName = storedKey;

    if (attachment) {
      const p = attachment.problem;
      const isOwner = p.userId === user.id;
      const isAdmin = user.role === "ADMIN";
      const isRelatedExpert =
        user.expertProfileId !== null &&
        (p.invites.some((i) => i.expertId === user.expertProfileId) ||
          p.proposals.some((pr) => pr.expertId === user.expertProfileId) ||
          p.confidentiality === "PUBLIC");

      if (!isOwner && !isAdmin && !isRelatedExpert) {
        return NextResponse.json(
          { error: "You do not have permission to view this private attachment." },
          { status: 403 }
        );
      }
      mimeType = attachment.mimeType;
      downloadName = attachment.originalName;
    } else {
      const verDoc = await prisma.verificationDocument.findFirst({
        where: { storedKey },
        include: { expert: true },
      });

      if (!verDoc) {
        return NextResponse.json({ error: "File not found." }, { status: 404 });
      }

      const isExpertOwner = verDoc.expert.userId === user.id;
      const isAdmin = user.role === "ADMIN";
      if (!isExpertOwner && !isAdmin) {
        return NextResponse.json(
          { error: "Only the expert or verification coordinator can inspect this credential." },
          { status: 403 }
        );
      }
      mimeType = verDoc.mimeType;
      downloadName = verDoc.fileName;
    }

    const bytes = await readPrivateFile(storedKey);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `inline; filename="${downloadName.replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("Private file error:", err);
    return NextResponse.json({ error: "Unable to load file." }, { status: 404 });
  }
}
