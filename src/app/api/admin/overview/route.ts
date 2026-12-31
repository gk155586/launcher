import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { PILOT_METRICS_TARGETS } from "@/lib/constants";
import { getPlatformSetting } from "@/lib/platform";
import { signFileUrl } from "@/lib/security";

export async function GET() {
  try {
    await requireUser(["ADMIN"]);

    const [
      setting,
      verifiedExperts,
      registeredUsers,
      submittedProblems,
      successfulConnections,
      completedConsultations,
      expertsQueue,
      problems,
      users,
      unlocks,
      reports,
      reviews,
      auditLogs,
      categories,
    ] = await Promise.all([
      getPlatformSetting(),
      prisma.expertProfile.count({ where: { verificationStatus: "VERIFIED" } }),
      prisma.user.count({ where: { role: "USER" } }),
      prisma.problem.count(),
      prisma.contactUnlock.count({ where: { status: "PAID" } }),
      prisma.consultation.count({ where: { status: "COMPLETED" } }),
      prisma.expertProfile.findMany({
        orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, locality: true, isActive: true },
          },
          categories: { include: { category: true } },
          verificationDocuments: { orderBy: { createdAt: "desc" } },
        },
      }),
      prisma.problem.findMany({
        orderBy: [{ urgency: "desc" }, { createdAt: "desc" }],
        include: {
          user: { select: { name: true, businessName: true, locality: true } },
          category: { select: { name: true } },
          _count: { select: { proposals: true, invites: true, consultations: true } },
        },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          businessName: true,
          city: true,
          locality: true,
          isActive: true,
          emailVerifiedAt: true,
          createdAt: true,
        },
      }),
      prisma.contactUnlock.findMany({
        orderBy: { paidAt: "desc" },
        include: {
          user: { select: { name: true, email: true } },
          expert: { include: { user: { select: { name: true } } } },
        },
      }),
      prisma.report.findMany({
        orderBy: { createdAt: "desc" },
        include: { reporter: { select: { name: true, email: true } } },
      }),
      prisma.review.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true } },
          expert: { include: { user: { select: { name: true } } } },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { actor: { select: { name: true, role: true } } },
      }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        include: {
          _count: { select: { experts: true, problems: true } },
          subcategories: true,
        },
      }),
    ]);

    const totalPlatformRevenue = unlocks
      .filter((u) => u.status === "PAID")
      .reduce((acc, u) => acc + u.amountPaid, 0);

    return NextResponse.json({
      setting,
      metrics: {
        verifiedExperts,
        registeredUsers,
        submittedProblems,
        successfulConnections,
        completedConsultations,
        totalPlatformRevenue,
        targets: PILOT_METRICS_TARGETS,
      },
      experts: expertsQueue.map((e) => ({
        ...e,
        verificationDocuments: e.verificationDocuments.map((d) => ({
          ...d,
          signedUrl: signFileUrl(d.storedKey),
        })),
      })),
      problems,
      users,
      unlocks,
      reports,
      reviews,
      auditLogs,
      categories,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Admin overview GET error:", err);
    return NextResponse.json({ error: "Unable to load admin overview." }, { status: 500 });
  }
}
