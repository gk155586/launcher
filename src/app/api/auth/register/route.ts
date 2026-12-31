import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword, hashToken } from "@/lib/auth";
import { checkRateLimit, getClientIp, recordAuditLog } from "@/lib/security";
import { isGmailAddress } from "@/lib/mailer";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid Gmail address").toLowerCase(),
  otp: z.string().trim().length(6, "Enter the 6-digit Gmail OTP"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  role: z.enum(["USER", "EXPERT"]).default("USER"),
  phone: z.string().trim().min(8, "Enter a valid mobile number").max(20),
  whatsappNumber: z.string().trim().max(20).optional().nullable(),
  businessName: z.string().trim().max(120).optional().nullable(),
  businessType: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().max(60).default("Nanded"),
  locality: z.string().trim().max(80).optional().nullable(),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: "You must accept the Platform Terms and Privacy Policy.",
  }),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`register:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (!isGmailAddress(data.email)) {
      return NextResponse.json(
        { error: "Please register with a valid @gmail.com address." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this Gmail already exists. Please sign in." },
        { status: 409 }
      );
    }

    // Verify one-time Gmail OTP
    const otpRecord = await prisma.emailOtp.findFirst({
      where: {
        email: data.email,
        verifiedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord || otpRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Gmail OTP has expired or was not requested. Request a new code." },
        { status: 400 }
      );
    }

    if (otpRecord.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many incorrect OTP attempts. Request a new OTP." },
        { status: 429 }
      );
    }

    const expectedHash = hashToken(`${data.email}:${data.otp}`);
    if (otpRecord.otpHash !== expectedHash) {
      await prisma.emailOtp.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json(
        { error: "Incorrect 6-digit Gmail OTP. Please check and try again." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(data.password);
    const now = new Date();

    const user = await prisma.$transaction(async (tx) => {
      await tx.emailOtp.update({
        where: { id: otpRecord.id },
        data: { verifiedAt: now },
      });

      const created = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          emailVerifiedAt: now,
          passwordHash,
          role: data.role,
          phone: data.phone,
          whatsappNumber: data.whatsappNumber || data.phone,
          businessName: data.businessName || null,
          businessType: data.businessType || null,
          city: data.city || "Nanded",
          locality: data.locality || null,
          consentAcceptedAt: now,
        },
      });

      await tx.consentRecord.create({
        data: {
          userId: created.id,
          consentType: "PLATFORM_TERMS",
          granted: true,
        },
      });

      if (data.role === "EXPERT") {
        await tx.expertProfile.create({
          data: {
            userId: created.id,
            headline: "Specialist in Nanded",
            bio: "Complete your professional bio, qualifications, and categories to submit for verification.",
            qualifications: "Pending profile completion",
            yearsExperience: 1,
            consultationFee: 0,
            pricingModel: "PLATFORM_FEE",
            consultationModes: "ONLINE,IN_PERSON",
            availabilityStatus: "AVAILABLE",
            verificationStatus: "PENDING",
          },
        });
      }

      return created;
    });

    await createSession(user.id, user.role, req.headers.get("user-agent"));
    await recordAuditLog({
      actorId: user.id,
      action: "USER_REGISTERED_GMAIL_VERIFIED",
      entityType: "User",
      entityId: user.id,
      metadata: { role: user.role, city: user.city },
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          city: user.city,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
