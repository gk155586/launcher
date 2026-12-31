"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, UserCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SlidingTaskbar } from "@/components/SlidingNav";

export default function ExpertDeskLoginPage() {
  const router = useRouter();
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
        setError(data.error || "Invalid credentials.");
        return;
      }
      if (data.user.role !== "EXPERT" && data.user.role !== "ADMIN") {
        setError("This portal is for verified Experts only.");
        return;
      }
      router.push("/expert-desk");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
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
        <div className="lg:col-span-6 space-y-4 animate-text-rise">
          <BrandLogo size="lg" />
          <div className="overflow-hidden rounded-3xl border-2 border-[#e4ddd1] bg-white shadow-xl">
            <img
              src="/images/verified-trust.jpg"
              alt="Verified local experts on Launcher"
              className="w-full h-56 object-cover"
            />
            <div className="p-5 space-y-2">
              <h2 className="font-heading text-lg font-bold text-[#13202e]">
                Serve local Nanded clients directly
              </h2>
              <p className="text-xs text-[#4a5565] leading-relaxed">
                Experts never pay listing charges and don’t set platform fees—clients unlock your verified contact details through a single platform fee.
              </p>
              <div className="text-xs font-semibold text-[#0f6d52] flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                <span>Saved Gmail login after one-time verification</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 surface-card p-6 sm:p-8 bg-white/95 backdrop-blur-md shadow-2xl border-2 border-[#e4ddd1] space-y-5">
          <SlidingTaskbar
            variant="emerald"
            activeKey="/expert-desk/login"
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
                Expert Desk Login
              </h1>
              <p className="text-xs text-[#5e6a78]">
                Sign in with your verified expert Gmail
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Expert Gmail Address
              </label>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-3 pr-10 text-sm focus:border-[#0f6d52] focus:bg-white focus:outline-none"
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
              className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6d52] py-3.5 text-sm font-bold text-white hover:bg-[#0b543f]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              <span>Enter Expert Desk</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#e4ddd1] text-center text-xs text-[#5e6a78] space-x-3">
            <Link href="/expert-desk/register" className="font-bold text-[#0f6d52] hover:underline">
              Verify Gmail &amp; Register as Expert
            </Link>
            <span>•</span>
            <Link href="/become-expert" className="font-semibold text-[#4a5565] hover:underline">
              Verification Info
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
