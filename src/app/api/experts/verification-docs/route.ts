import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog, savePrivateFile, signFileUrl } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(["EXPERT", "ADMIN"]);
    const expert = await prisma.expertProfile.findUnique({
      where: { userId: user.id },
    });

    if (!expert) {
      return NextResponse.json(
        { error: "Please create your expert profile before uploading verification documents." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const docType = String(formData.get("docType") || "CREDENTIAL");
    const title = String(formData.get("title") || "Supporting Credential").trim();
    const file = formData.get("file");

    if (!["IDENTITY", "CREDENTIAL", "LICENSE", "PORTFOLIO"].includes(docType)) {
      return NextResponse.json({ error: "Invalid document type." }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a document file." }, { status: 400 });
    }

    const stored = await savePrivateFile(file, "verification");

    const doc = await prisma.$transaction(async (tx) => {
      const created = await tx.verificationDocument.create({
        data: {
          expertId: expert.id,
          docType,
          title: title.slice(0, 120),
          fileName: stored.originalName,
          storedKey: stored.storedKey,
          mimeType: stored.mimeType,
          sizeBytes: stored.sizeBytes,
          status: "PENDING",
        },
      });

      if (expert.verificationStatus === "PENDING") {
        await tx.expertProfile.update({
          where: { id: expert.id },
          data: { verificationStatus: "UNDER_REVIEW" },
        });
        await tx.verificationCheck.create({
          data: {
            expertId: expert.id,
            reviewerId: user.id,
            fromStatus: "PENDING",
            toStatus: "UNDER_REVIEW",
            notes: "Expert uploaded verification document; awaiting coordinator review.",
          },
        });
      }

      return created;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "VERIFICATION_DOC_UPLOADED",
      entityType: "VerificationDocument",
      entityId: doc.id,
      metadata: { docType, expertId: expert.id },
    });

    return NextResponse.json(
      {
        document: {
          ...doc,
          signedUrl: signFileUrl(doc.storedKey),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
