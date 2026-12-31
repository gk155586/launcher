import { prisma } from "./prisma";
import { DEFAULT_PLATFORM_FEE } from "./constants";

export async function getPlatformSetting() {
  const existing = await prisma.platformSetting.findUnique({
    where: { id: "global" },
  });
  if (existing) return existing;

  return prisma.platformSetting.create({
    data: {
      id: "global",
      platformConnectionFee: DEFAULT_PLATFORM_FEE,
      currency: "INR",
      feeDescription:
        "One-time platform access fee to unlock verified expert phone, WhatsApp & email details.",
    },
  });
}
