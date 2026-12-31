import { prisma } from "./prisma";
import { parseCsvModes } from "./constants";
import { getPlatformSetting } from "./platform";
import { buildWhatsAppUrl, signFileUrl } from "./security";
import type { SessionUser } from "./auth";

export async function loadUserDeskData(userId: string) {
  const [problems, consultations, unlocks, setting] = await Promise.all([
    prisma.problem.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { name: true } },
        _count: { select: { proposals: true, invites: true, messages: true } },
      },
    }),
    prisma.consultation.findMany({
      where: { userId },
      orderBy: { scheduledFor: "desc" },
      include: {
        problem: { select: { id: true, title: true } },
        expert: {
          include: {
            user: { select: { name: true, whatsappNumber: true, phone: true } },
          },
        },
        reviews: { select: { id: true } },
      },
    }),
    prisma.contactUnlock.findMany({
      where: { userId, status: "PAID" },
      orderBy: { paidAt: "desc" },
      include: {
        expert: {
          include: {
            user: {
              select: { name: true, email: true, phone: true, whatsappNumber: true, locality: true },
            },
            categories: { include: { category: { select: { name: true } } } },
          },
        },
      },
    }),
    getPlatformSetting(),
  ]);

  return {
    platformConnectionFee: setting.platformConnectionFee,
    problems: problems.map((p) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      urgency: p.urgency,
      confidentiality: p.confidentiality,
      locality: p.locality,
      categoryName: p.category.name,
      proposalCount: p._count.proposals,
      inviteCount: p._count.invites,
      messageCount: p._count.messages,
      createdAt: p.createdAt.toISOString(),
    })),
    unlockedExperts: unlocks.map((u) => ({
      id: u.id,
      expertId: u.expertId,
      name: u.expert.user.name,
      headline: u.expert.headline,
      categoryName: u.expert.categories[0]?.category.name || "Specialist",
      locality: u.expert.user.locality,
      amountPaid: u.amountPaid,
      invoiceNumber: u.invoiceNumber,
      paidAt: u.paidAt.toISOString(),
      phone: u.expert.user.phone,
      email: u.expert.user.email,
      whatsappUrl: buildWhatsAppUrl(
        u.expert.user.whatsappNumber || u.expert.user.phone,
        `Namaste ${u.expert.user.name}, I connected with you on Launcher.`
      ),
    })),
    consultations: consultations.map((c) => ({
      id: c.id,
      expertId: c.expertId,
      expertName: c.expert.user.name,
      expertHeadline: c.expert.headline,
      problemId: c.problemId,
      problemTitle: c.problem?.title ?? null,
      scheduledFor: c.scheduledFor.toISOString(),
      mode: c.mode,
      locationOrLink: c.locationOrLink,
      agenda: c.agenda,
      status: c.status,
      whatsappUrl:
        c.whatsappHandoffAllowed &&
        c.expert.whatsappConsent &&
        ["CONFIRMED", "COMPLETED"].includes(c.status)
          ? buildWhatsAppUrl(
              c.expert.user.whatsappNumber || c.expert.user.phone,
              `Namaste ${c.expert.user.name}, following up on our Launcher consultation.`
            )
          : null,
      hasReview: c.reviews.length > 0,
    })),
  };
}

export async function loadExpertDeskData(user: SessionUser) {
  let profile = await prisma.expertProfile.findUnique({
    where: { userId: user.id },
    include: {
      categories: true,
      skills: { include: { skill: true } },
      serviceAreas: true,
      verificationDocuments: { orderBy: { createdAt: "desc" } },
      reviews: { where: { isModeratedHidden: false }, select: { rating: true } },
      proposals: {
        where: {
          status: "ACCEPTED",
          problem: { status: { in: ["COMPLETED", "CLOSED"] } },
        },
        select: { problemId: true },
      },
    },
  });

  if (!profile) {
    profile = await prisma.expertProfile.create({
      data: {
        userId: user.id,
        headline: "Specialist in Nanded",
        bio: "Describe your background and domain expertise.",
        qualifications: "Add degrees or certifications",
      },
      include: {
        categories: true,
        skills: { include: { skill: true } },
        serviceAreas: true,
        verificationDocuments: true,
        reviews: { where: { isModeratedHidden: false }, select: { rating: true } },
        proposals: {
          where: {
            status: "ACCEPTED",
            problem: { status: { in: ["COMPLETED", "CLOSED"] } },
          },
          select: { problemId: true },
        },
      },
    });
  }

  const [categories, problems, consultations, unlocksCount] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { subcategories: { orderBy: { name: "asc" } } },
    }),
    prisma.problem.findMany({
      where: {
        OR: [
          { invites: { some: { expertId: profile.id } } },
          { proposals: { some: { expertId: profile.id } } },
          {
            AND: [
              { status: { in: ["OPEN", "MATCHED"] } },
              { confidentiality: "PUBLIC" },
              ...(profile.categories.length > 0
                ? [{ categoryId: { in: profile.categories.map((c) => c.categoryId) } }]
                : []),
            ],
          },
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true } },
        category: { select: { name: true } },
        invites: { where: { expertId: profile.id } },
        proposals: { where: { expertId: profile.id } },
      },
    }),
    prisma.consultation.findMany({
      where: { expertId: profile.id },
      orderBy: { scheduledFor: "desc" },
      include: {
        user: {
          select: { name: true, businessName: true, phone: true, whatsappNumber: true },
        },
      },
    }),
    prisma.contactUnlock.count({
      where: { expertId: profile.id, status: "PAID" },
    }),
  ]);

  const solvedKeys = new Set<string>();
  for (const c of consultations) {
    if (c.status === "COMPLETED") {
      solvedKeys.add(c.problemId ? `p:${c.problemId}` : `c:${c.id}`);
    }
  }
  for (const p of profile.proposals) {
    solvedKeys.add(`p:${p.problemId}`);
  }

  return {
    profile: {
      id: profile.id,
      headline: profile.headline,
      bio: profile.bio,
      qualifications: profile.qualifications,
      licences: profile.licences,
      yearsExperience: profile.yearsExperience,
      consultationModes: parseCsvModes(profile.consultationModes),
      availabilityStatus: profile.availabilityStatus,
      availabilityNotes: profile.availabilityNotes,
      verificationStatus: profile.verificationStatus,
      verificationScope: profile.verificationScope,
      verificationNotes: profile.verificationNotes,
      whatsappConsent: profile.whatsappConsent,
      portfolioSummary: profile.portfolioSummary,
      phone: user.phone,
      whatsappNumber: user.whatsappNumber,
      locality: user.locality,
      categoryId: profile.categories[0]?.categoryId || categories[0]?.id || "",
      subcategoryId: profile.categories[0]?.subcategoryId || null,
      skillNames: profile.skills.map((s) => s.skill.name),
      serviceLocalities: profile.serviceAreas.map((a) => a.locality),
      problemsSolvedCount: solvedKeys.size,
      unlockedClientsCount: unlocksCount,
      reviewCount: profile.reviews.length,
      verificationDocuments: profile.verificationDocuments.map((d) => ({
        id: d.id,
        docType: d.docType,
        title: d.title,
        fileName: d.fileName,
        status: d.status,
        signedUrl: signFileUrl(d.storedKey),
      })),
    },
    categories,
    enquiries: problems.map((p) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      urgency: p.urgency,
      locality: p.locality,
      categoryName: p.category.name,
      ownerName: p.user.name,
      isInvited: p.invites.length > 0,
      myProposalStatus: p.proposals[0]?.status ?? null,
    })),
    consultations: consultations.map((c) => ({
      id: c.id,
      userName: c.user.name,
      businessName: c.user.businessName,
      scheduledFor: c.scheduledFor.toISOString(),
      mode: c.mode,
      agenda: c.agenda,
      status: c.status,
      clientWhatsappUrl:
        c.whatsappHandoffAllowed && ["CONFIRMED", "COMPLETED"].includes(c.status)
          ? buildWhatsAppUrl(
              c.user.whatsappNumber || c.user.phone,
              `Namaste ${c.user.name}, this is ${user.name} from Launcher confirming our session.`
            )
          : null,
    })),
  };
}
