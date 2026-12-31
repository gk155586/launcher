"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, MailCheck, UserCheck } from "lucide-react";
import { NANDED_LOCALITIES } from "@/lib/constants";
import { BrandLogo } from "@/components/BrandLogo";
import { SlidingTaskbar } from "@/components/SlidingNav";

export default function ExpertRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<"DETAILS" | "OTP">("DETAILS");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [locality, setLocality] = useState<string>("Vazirabad");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!consentAccepted) {
      setError("Please accept the Expert Verification Policy.");
      return;
    }
    setLoading(true);
    setError(null);
    setDevOtpPreview(null);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, purpose: "REGISTER_EXPERT" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send Gmail OTP.");
      } else {
        setOtpNotice(data.message);
        if (data.devOtpPreview) setDevOtpPreview(data.devOtpPreview);
        setStep("OTP");
      }
    } catch {
      setError("Network error sending OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyAndRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          otp,
          phone,
          whatsappNumber: phone,
          city: "Nanded",
          locality,
          role: "EXPERT",
          password,
          consentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to verify OTP and register.");
      } else {
        router.push("/expert-desk/profile");
        router.refresh();
      }
    } catch {
      setError("Network error creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12 overflow-hidden bg-[#faf8f4]">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
        style={{ backgroundImage: "url('/images/verified-trust.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#faf8f4]/95 via-[#faf8f4]/90 to-emerald-50/90" />

      <div className="relative z-10 w-full max-w-4xl grid gap-8 lg:grid-cols-12 items-center">
        <div className="lg:col-span-5 space-y-4 animate-text-rise">
          <BrandLogo size="lg" />
          <div className="overflow-hidden rounded-3xl border-2 border-[#e4ddd1] bg-white shadow-xl">
            <img
              src="/images/verified-trust.jpg"
              alt="Verify Gmail and upload professional proof"
              className="w-full h-56 object-cover"
            />
            <div className="p-5 space-y-2">
              <h2 className="font-heading text-lg font-bold text-[#13202e]">
                Real Verified Professionals Only
              </h2>
              <p className="text-xs text-[#4a5565] leading-relaxed">
                Verify your Gmail once via OTP, complete your expertise profile, and upload your ID/degree for Admin verification. Clients unlock your contact via the platform fee.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 surface-card p-6 sm:p-8 bg-white/95 backdrop-blur-md shadow-2xl border-2 border-[#e4ddd1] space-y-5">
          <SlidingTaskbar
            variant="emerald"
            activeKey="/expert-desk/register"
            items={[
              { key: "/expert-desk/login", href: "/expert-desk/login", label: "Expert Sign In" },
              { key: "/expert-desk/register", href: "/expert-desk/register", label: "Expert Register" },
            ]}
          />

          <div className="flex items-center gap-3 animate-text-rise">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0f6d52] text-white">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#13202e]">
                {step === "DETAILS" ? "Expert Registration" : "Verify Your Gmail OTP"}
              </h1>
              <p className="text-xs text-[#5e6a78]">
                {step === "DETAILS" ? "Step 1 of 2 • Your credentials" : "Step 2 of 2 • One-time OTP"}
              </p>
            </div>
          </div>

          {step === "DETAILS" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name *"
                  className="rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Gmail Address (@gmail.com) *"
                  className="rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone / WhatsApp *"
                  className="rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                />
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                >
                  {NANDED_LOCALITIES.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters — saved for future logins) *"
                  className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 pr-10 text-sm focus:border-[#0f6d52] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5e6a78] hover:text-[#13202e]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-[#faf8f4] border border-[#e4ddd1] p-3 text-xs text-[#4a5565] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#0f6d52]"
                />
                <span>
                  I accept the Expert Terms &amp; Verification Policy and understand my contact stays locked until a user pays the Launcher platform fee.
                </span>
              </label>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6d52] py-3.5 text-sm font-bold text-white hover:bg-[#0b543f]"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
                <span>Send One-Time Gmail OTP</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAndRegister} className="animate-menu-pop space-y-4">
              {otpNotice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-[#0f6d52]">
                  <div className="font-bold">{otpNotice}</div>
                  {devOtpPreview && (
                    <div className="mt-1.5 rounded-lg bg-white px-3 py-2 font-mono text-sm font-extrabold text-[#13202e] border border-emerald-200">
                      Local OTP Preview: {devOtpPreview}
                    </div>
                  )}
                </div>
              )}

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit Gmail OTP"
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em]"
              />

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
                  {error}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep("DETAILS")}
                  className="rounded-xl border border-[#d9d0c2] bg-white px-4 py-3 text-xs font-bold text-[#4a5565]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6d52] py-3.5 text-sm font-bold text-white"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  <span>Verify Gmail &amp; Enter Expert Desk</span>
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-[#5e6a78] pt-2 border-t border-[#e4ddd1]">
            Already verified?{" "}
            <Link href="/expert-desk/login" className="font-bold text-[#0f6d52] hover:underline">
              Sign in to Expert Desk →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
