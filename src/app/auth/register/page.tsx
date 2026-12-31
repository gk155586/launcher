"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, MailCheck, ShieldCheck } from "lucide-react";
import { NANDED_LOCALITIES } from "@/lib/constants";
import { BrandLogo } from "@/components/BrandLogo";
import { SlidingTaskbar } from "@/components/SlidingNav";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<"DETAILS" | "OTP">("DETAILS");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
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
      setError("Please accept the Terms & Privacy Policy.");
      return;
    }
    setLoading(true);
    setError(null);
    setDevOtpPreview(null);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, purpose: "REGISTER_USER" }),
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
          businessName,
          city: "Nanded",
          locality,
          role: "USER",
          password,
          consentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to verify OTP and register.");
      } else {
        router.push("/user-desk");
        router.refresh();
      }
    } catch {
      setError("Network error creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex items-center py-10 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
        style={{ backgroundImage: "url('/images/step-1-describe.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#faf8f4]/95 via-[#faf8f4]/90 to-[#f2ebe0]/95" />

      <div className="relative z-10 mx-auto max-w-5xl w-full grid gap-8 lg:grid-cols-12 items-center">
        {/* Left Visual Guide */}
        <div className="lg:col-span-5 space-y-5 animate-text-rise">
          <BrandLogo size="lg" />
          <div className="overflow-hidden rounded-3xl border-2 border-[#e4ddd1] bg-white shadow-xl">
            <div className="relative">
              <img
                src="/images/step-1-describe.jpg"
                alt="Verify Gmail once and start solving business problems"
                className="w-full h-56 object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-[#13202e]/85 px-4 py-2 text-white backdrop-blur-md text-xs font-semibold flex items-center justify-between">
                <span>1-Time Gmail Verification</span>
                <span className="rounded-full bg-[#0f6d52] px-2.5 py-0.5 text-[11px] font-bold">
                  Saved Forever
                </span>
              </div>
            </div>
            <div className="p-5 space-y-3">
              <h2 className="font-heading text-lg font-bold text-[#13202e]">
                Verify Gmail just once
              </h2>
              <p className="text-xs leading-relaxed text-[#4a5565]">
                We check a 6-digit OTP on your Gmail during signup to keep accounts authentic. Once verified, your Gmail and password are saved for all future logins—no repeated OTP needed.
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#0f6d52]">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Submit problems in minutes
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Real Nanded experts
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Registration Form */}
        <div className="lg:col-span-7 surface-card p-6 sm:p-8 bg-white/95 backdrop-blur-md shadow-2xl border-2 border-[#e4ddd1] space-y-5">
          <SlidingTaskbar
            variant="clay"
            activeKey="/auth/register"
            items={[
              { key: "/auth/login", href: "/auth/login", label: "Sign In" },
              { key: "/auth/register", href: "/auth/register", label: "Create Account" },
            ]}
          />

          <div className="animate-text-rise">
            <span className="text-xs font-bold uppercase tracking-wider text-[#c85a17]">
              {step === "DETAILS" ? "Step 1 of 2 • Account Details" : "Step 2 of 2 • Gmail OTP"}
            </span>
            <h1 className="font-display mt-1 text-3xl font-bold text-[#13202e]">
              Create Business Account
            </h1>
          </div>

          {step === "DETAILS" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#4a5565] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4a5565] mb-1">
                    Gmail Address (@gmail.com) *
                  </label>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#4a5565] mb-1">
                    Mobile / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4a5565] mb-1">
                    Nanded Locality
                  </label>
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  >
                    {NANDED_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#4a5565] mb-1">
                    Business / Shop Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Nanded Foods"
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4a5565] mb-1">
                    Create Password (min 6 chars) *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Saved for future logins"
                      className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 pr-10 text-sm focus:border-[#c85a17] focus:bg-white focus:outline-none"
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
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-[#faf8f4] border border-[#e4ddd1] p-3 text-xs text-[#4a5565] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#0f6d52]"
                />
                <span>
                  I accept the Launcher Terms of Service &amp; Privacy Policy and agree to save my verified Gmail credentials for future sign-ins.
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
                className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#c85a17] py-3.5 text-sm font-bold text-white hover:bg-[#a94910] disabled:opacity-60"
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

              <div>
                <label className="block text-xs font-bold text-[#4a5565] mb-1">
                  Enter 6-Digit Gmail OTP sent to {email}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code"
                  className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em]"
                />
              </div>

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
                  className="btn-kinetic flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6d52] py-3.5 text-sm font-bold text-white hover:bg-[#0b543f] disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  <span>Verify Gmail &amp; Save Account</span>
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-[#5e6a78] pt-2 border-t border-[#e4ddd1]">
            Already verified?{" "}
            <Link href="/auth/login" className="font-bold text-[#c85a17] hover:underline">
              Sign in with your saved Gmail →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
