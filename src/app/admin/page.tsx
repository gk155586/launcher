import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformSetting } from "@/lib/platform";
import { signFileUrl } from "@/lib/security";
import AdminDashboardClient from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/admin/login");
  }
  if (user.role !== "ADMIN") {
    redirect(user.role === "EXPERT" ? "/expert-desk" : "/user-desk");
  }

  const [
    setting,
    verifiedExperts,
    registeredUsers,
    submittedProblems,
    successfulConnections,
    completedConsultations,
    experts,
    problems,
    reports,
    reviews,
    unlocks,
    categories,
    users,
    auditLogs,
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
        user: { select: { name: true, email: true, locality: true } },
        categories: { include: { category: { select: { name: true } } } },
        verificationDocuments: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.problem.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, businessName: true } },
        category: { select: { name: true } },
        _count: { select: { proposals: true, invites: true } },
      },
    }),
    prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      include: { reporter: { select: { name: true } } },
    }),
    prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true } },
        expert: { include: { user: { select: { name: true } } } },
      },
    }),
    prisma.contactUnlock.findMany({
      orderBy: { paidAt: "desc" },
      include: {
        user: { select: { name: true } },
        expert: { include: { user: { select: { name: true } } } },
      },
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { experts: true, problems: true, subcategories: true } } },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        businessName: true,
        locality: true,
        isActive: true,
        emailVerifiedAt: true,
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { actor: { select: { name: true } } },
    }),
  ]);

  const totalPlatformRevenue = unlocks
    .filter((u) => u.status === "PAID")
    .reduce((acc, u) => acc + u.amountPaid, 0);

  return (
    <AdminDashboardClient
      setting={{
        platformConnectionFee: setting.platformConnectionFee,
        feeDescription: setting.feeDescription,
      }}
      metrics={{
        verifiedExperts,
        registeredUsers,
        submittedProblems,
        successfulConnections,
        completedConsultations,
        totalPlatformRevenue,
      }}
      experts={experts.map((e) => ({
        id: e.id,
        name: e.user.name,
        email: e.user.email,
        locality: e.user.locality,
        headline: e.headline,
        qualifications: e.qualifications,
        licences: e.licences,
        verificationStatus: e.verificationStatus,
        verificationScope: e.verificationScope,
        isFeatured: e.isFeatured,
        categoryName: e.categories[0]?.category.name || "Unassigned",
        documents: e.verificationDocuments.map((d) => ({
          id: d.id,
          docType: d.docType,
          title: d.title,
          fileName: d.fileName,
          signedUrl: signFileUrl(d.storedKey),
        })),
      }))}
      problems={problems.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        urgency: p.urgency,
        needsCoordinatorHelp: p.needsCoordinatorHelp,
        categoryName: p.category.name,
        userName: p.user.name,
        businessName: p.user.businessName,
        proposalCount: p._count.proposals,
        inviteCount: p._count.invites,
      }))}
      reports={reports.map((r) => ({
        id: r.id,
        targetType: r.targetType,
        targetId: r.targetId,
        reason: r.reason,
        details: r.details,
        status: r.status,
        reporterName: r.reporter.name,
        createdAt: r.createdAt.toISOString(),
      }))}
      reviews={reviews.map((rev) => ({
        id: rev.id,
        rating: rev.rating,
        title: rev.title,
        comment: rev.comment,
        isModeratedHidden: rev.isModeratedHidden,
        userName: rev.user.name,
        expertName: rev.expert.user.name,
      }))}
      unlocks={unlocks.map((u) => ({
        id: u.id,
        invoiceNumber: u.invoiceNumber,
        amountPaid: u.amountPaid,
        status: u.status,
        paidAt: u.paidAt.toISOString(),
        userName: u.user.name,
        expertName: u.expert.user.name,
      }))}
      categories={categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        expertCount: c._count.experts,
        problemCount: c._count.problems,
        subcategoryCount: c._count.subcategories,
      }))}
      users={users.map((u) => ({
        ...u,
        emailVerified: Boolean(u.emailVerifiedAt),
      }))}
      auditLogs={auditLogs.map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        actorName: l.actor?.name ?? null,
        metadataJson: l.metadataJson,
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}
