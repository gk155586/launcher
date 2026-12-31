"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SlidingTaskbar } from "@/components/SlidingNav";

function UserLoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid Gmail or password.");
        return;
      }

      const roleRedirect =
        data.user.role === "ADMIN"
          ? "/admin"
          : data.user.role === "EXPERT"
            ? "/expert-desk"
            : "/user-desk";

      router.push(nextPath || roleRedirect);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex items-center py-10 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Soft atmospheric background illustration */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
        style={{ backgroundImage: "url('/images/hero-collaboration.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#faf8f4]/95 via-[#faf8f4]/88 to-[#f2ebe0]/95" />

      <div className="relative z-10 mx-auto max-w-5xl w-full grid gap-8 lg:grid-cols-12 items-center">
        {/* Visual Side Card */}
        <div className="lg:col-span-6 space-y-5 animate-text-rise">
          <BrandLogo size="lg" />
          <div className="overflow-hidden rounded-3xl border-2 border-[#e4ddd1] bg-white shadow-xl">
            <div className="relative">
              <img
                src="/images/hero-collaboration.jpg"
                alt="Nanded business owners collaborating with verified experts"
                className="w-full h-64 object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-[#13202e]/85 px-4 py-2.5 text-white backdrop-blur-md flex items-center justify-between text-xs font-semibold">
                <span>One-time Gmail check • Saved forever</span>
                <span className="rounded-full bg-[#c85a17] px-2.5 py-0.5 text-[11px] font-bold">
                  Nanded
                </span>
              </div>
            </div>
            <div className="p-6 space-y-2.5">
              <h2 className="font-heading text-xl font-bold text-[#13202e]">
                Welcome back to your User Desk
              </h2>
              <p className="text-sm text-[#4a5565] leading-relaxed">
                Once your Gmail is verified during sign-up, your credentials are saved—log in directly anytime without repeating OTP checks.
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-[#0f6d52]">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Real-time updates
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Private problem files
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Sign-In Form */}
        <div className="lg:col-span-6 surface-card p-6 sm:p-8 space-y-5 bg-white/95 backdrop-blur-md shadow-2xl border-2 border-[#e4ddd1]">
          <SlidingTaskbar
            variant="clay"
            activeKey="/auth/login"
            items={[
              { key: "/auth/login", href: "/auth/login", label: "Sign In" },
              { key: "/auth/register", href: "/auth/register", label: "Create Account" },
            ]}
          />

          <div className="animate-text-rise">
            <span className="text-xs font-bold uppercase tracking-wider text-[#c85a17]">
              Saved Gmail Sign In
            </span>
            <h1 className="font-display mt-1 text-3xl font-bold text-[#13202e]">
              Sign In
            </h1>
            <p className="mt-1 text-sm text-[#4a5565]">
              Enter your verified Gmail and password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Verified Gmail Address
              </label>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-3 text-sm focus:border-[#c85a17] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-[#4a5565]">
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-semibold text-[#c85a17] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-3 pr-11 text-sm focus:border-[#c85a17] focus:bg-white focus:outline-none transition-colors"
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

            {error && (
              <div className="animate-menu-pop rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#c85a17] py-3.5 text-sm font-bold text-white hover:bg-[#a94910] disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              <span>Sign In to My User Desk</span>
            </button>
          </form>

          <p className="text-center text-xs text-[#5e6a78] pt-2 border-t border-[#e4ddd1]">
            First time here?{" "}
            <Link href="/auth/register" className="font-bold text-[#c85a17] hover:underline">
              Verify Gmail once &amp; create account →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading sign-in...</div>}>
      <UserLoginFormInner />
    </Suspense>
  );
}
