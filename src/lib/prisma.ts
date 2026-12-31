import { PrismaClient } from "@/generated/prisma";

const globalForPrisma = globalThis as unknown as {
  prismaNandedSetu: PrismaClient | undefined;
};

function createClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const existing = globalForPrisma.prismaNandedSetu;
const hasLatestModels =
  Boolean(existing) &&
  typeof (existing as unknown as Record<string, unknown>)?.platformSetting === "object" &&
  typeof (existing as unknown as Record<string, unknown>)?.contactUnlock === "object" &&
  typeof (existing as unknown as Record<string, unknown>)?.emailOtp === "object";

export const prisma: PrismaClient = hasLatestModels
  ? (existing as PrismaClient)
  : createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaNandedSetu = prisma;
}
