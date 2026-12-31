"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      if (data.user.role !== "ADMIN") {
        setError("Access restricted to the single Launcher Admin account.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-[#13202e] flex items-center justify-center px-4 py-12 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-10"
        style={{ backgroundImage: "url('/images/verified-trust.jpg')" }}
      />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center text-white flex flex-col items-center">
          <BrandLogo size="lg" dark />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Single Unique Admin Control Desk</span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/15 bg-white p-6 sm:p-8 space-y-4 shadow-2xl"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-[#13202e]">
              Admin Sign In
            </h1>
            <p className="mt-1 text-xs text-[#5e6a78]">
              Manage platform fee, verify real experts, and oversee Nanded operations.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Admin Email
            </label>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@nandedsetu.in"
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Admin Password
            </label>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-3 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#13202e] py-3.5 text-sm font-bold text-white hover:bg-[#1f3247]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            <span>Enter Admin Desk</span>
          </button>
        </form>
      </div>
    </div>
  );
}
