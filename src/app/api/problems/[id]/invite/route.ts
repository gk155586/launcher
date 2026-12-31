import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const inviteSchema = z.object({
  expertId: z.string().min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const problem = await prisma.problem.findUnique({ where: { id } });

    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    if (problem.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the owner or coordinator can invite experts." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Expert ID is required." }, { status: 400 });
    }

    const expert = await prisma.expertProfile.findUnique({
      where: { id: parsed.data.expertId },
      include: { user: { select: { id: true, name: true } } },
    });

    if (!expert) {
      return NextResponse.json({ error: "Expert not found." }, { status: 404 });
    }

    const invite = await prisma.problemInvite.upsert({
      where: {
        problemId_expertId: {
          problemId: id,
          expertId: expert.id,
        },
      },
      create: {
        problemId: id,
        expertId: expert.id,
        status: "INVITED",
      },
      update: {},
    });

    if (problem.status === "OPEN") {
      await prisma.problem.update({
        where: { id },
        data: { status: "MATCHED" },
      });
    }

    await prisma.notification.create({
      data: {
        userId: expert.userId,
        title:
          user.role === "ADMIN"
            ? "Nanded Coordinator recommended you for a problem"
            : "You were invited to submit a proposal",
        body: problem.title,
        link: `/problems/${id}`,
        type: "MATCH",
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "EXPERT_INVITED_TO_PROBLEM",
      entityType: "Problem",
      entityId: id,
      metadata: { expertId: expert.id },
    });

    return NextResponse.json({ invite }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Problem invite POST error:", err);
    return NextResponse.json({ error: "Unable to invite expert." }, { status: 500 });
  }
}
