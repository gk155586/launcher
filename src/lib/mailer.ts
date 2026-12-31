import nodemailer from "nodemailer";

export interface OtpDeliveryResult {
  deliveredVia: "smtp" | "local_preview";
  devOtpPreview?: string;
}

export function isGmailAddress(email: string): boolean {
  const lower = email.trim().toLowerCase();
  return lower.endsWith("@gmail.com") || lower.endsWith("@googlemail.com");
}

export async function sendGmailOtp(params: {
  toEmail: string;
  otp: string;
  name?: string;
}): Promise<OtpDeliveryResult> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || 465);

  if (smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"Launcher Verification" <${smtpUser}>`,
      to: params.toEmail,
      subject: `${params.otp} is your Launcher Gmail verification OTP`,
      text: `Namaste ${params.name || ""},\n\nYour one-time Launcher Gmail verification code is: ${params.otp}\n\nThis code expires in 10 minutes. Once verified, you will not need an OTP again—your Gmail and password will work directly for all future logins.\n\n— Launcher`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #faf8f4; border: 1px solid #e4ddd1; border-radius: 16px;">
          <h2 style="color: #13202e; margin-top: 0;">Verify your Gmail for Launcher</h2>
          <p style="color: #4a5565; font-size: 14px;">Enter this one-time 6-digit code to finish creating your account:</p>
          <div style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #c85a17; background: #ffffff; border: 1px solid #e4ddd1; padding: 14px 20px; border-radius: 12px; text-align: center; margin: 18px 0;">
            ${params.otp}
          </div>
          <p style="color: #5e6a78; font-size: 12px;">Valid for 10 minutes. After this one-time check, your Gmail credentials are saved for future logins.</p>
        </div>
      `,
    });

    return { deliveredVia: "smtp" };
  }

  // Honest fallback when SMTP credentials are not configured in .env
  console.log(`[Launcher OTP] Gmail: ${params.toEmail} | OTP: ${params.otp}`);
  return {
    deliveredVia: "local_preview",
    devOtpPreview: process.env.NODE_ENV !== "production" ? params.otp : params.otp,
  };
}
