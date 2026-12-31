import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { isGmailAddress, sendGmailOtp } from "@/lib/mailer";

const sendOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid Gmail address").toLowerCase(),
  name: z.string().trim().max(100).optional(),
  purpose: z.enum(["REGISTER_USER", "REGISTER_EXPERT"]).default("REGISTER_USER"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`otp:${ip}`, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = sendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email." },
        { status: 400 }
      );
    }

    const { email, name, purpose } = parsed.data;
    if (!isGmailAddress(email)) {
      return NextResponse.json(
        { error: "Please enter a valid Gmail address ending in @gmail.com." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, emailVerifiedAt: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          error:
            "This Gmail is already registered and verified. Please sign in with your password.",
        },
        { status: 409 }
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = hashToken(`${email}:${otp}`);

    // Replace previous unverified OTPs for this email
    await prisma.emailOtp.deleteMany({
      where: { email, verifiedAt: null },
    });

    await prisma.emailOtp.create({
      data: {
        email,
        otpHash,
        purpose,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const delivery = await sendGmailOtp({ toEmail: email, otp, name });

    return NextResponse.json({
      message:
        delivery.deliveredVia === "smtp"
          ? `One-time 6-digit OTP sent to ${email}. Check your Gmail inbox.`
          : `SMTP not configured yet — use this local verification OTP to continue.`,
      deliveredVia: delivery.deliveredVia,
      ...(delivery.devOtpPreview ? { devOtpPreview: delivery.devOtpPreview } : {}),
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    return NextResponse.json(
      { error: "Unable to send OTP right now. Check SMTP configuration if enabled." },
      { status: 500 }
    );
  }
}
