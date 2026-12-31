import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "nd_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "nanded-desk-local-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "EXPERT" | "ADMIN";
  phone: string | null;
  whatsappNumber: string | null;
  businessName: string | null;
  businessType: string | null;
  city: string;
  locality: string | null;
  expertProfileId: string | null;
  verificationStatus: string | null;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function createSession(
  userId: string,
  role: string,
  userAgent?: string | null
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      userAgent: userAgent?.slice(0, 200) ?? null,
      expiresAt,
    },
  });

  const jwt = await new SignJWT({
    sub: userId,
    role,
    jti: rawToken,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getAuthSecret());

  const isHttps = (process.env.NEXT_PUBLIC_APP_URL || "").startsWith("https://");
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure: isHttps,
  });

  return jwt;
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, getAuthSecret());
      if (typeof payload.jti === "string") {
        await prisma.session.deleteMany({
          where: { tokenHash: hashToken(payload.jti) },
        });
      }
    } catch {
      // Invalid or expired token; clear cookie anyway
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (typeof payload.sub !== "string" || typeof payload.jti !== "string") {
      return null;
    }

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(payload.jti) },
      include: {
        user: {
          include: {
            expertProfile: {
              select: { id: true, verificationStatus: true },
            },
          },
        },
      },
    });

    if (!session || session.expiresAt < new Date() || !session.user.isActive) {
      return null;
    }

    const u = session.user;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as SessionUser["role"],
      phone: u.phone,
      whatsappNumber: u.whatsappNumber,
      businessName: u.businessName,
      businessType: u.businessType,
      city: u.city,
      locality: u.locality,
      expertProfileId: u.expertProfile?.id ?? null,
      verificationStatus: u.expertProfile?.verificationStatus ?? null,
    };
  } catch {
    return null;
  }
}

export async function requireUser(
  allowedRoles?: Array<"USER" | "EXPERT" | "ADMIN">
): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required. Please sign in.", 401);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AuthError("You do not have permission for this action.", 403);
  }
  return user;
}
