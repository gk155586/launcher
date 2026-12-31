"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [stage, setStage] = useState<"REQUEST" | "RESET" | "DONE">("REQUEST");
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to generate reset token.");
      return;
    }
    if (data.devResetToken) {
      setToken(data.devResetToken);
    }
    setInfo(data.message);
    setStage("RESET");
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to reset password.");
      return;
    }
    setInfo(data.message);
    setStage("DONE");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="surface-card p-6 sm:p-8 space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#13202e]">
          Reset Password
        </h1>

        {stage === "REQUEST" && (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-xs text-[#4a5565]">
              Enter your registered email to generate a 30-minute reset token.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.in"
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
            />
            {error && <p className="text-xs text-rose-700">{error}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#13202e] py-2.5 text-sm font-semibold text-white"
            >
              Send Reset Link
            </button>
          </form>
        )}

        {stage === "RESET" && (
          <form onSubmit={handleReset} className="space-y-4">
            {info && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-[#0f6d52]">
                {info}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#4a5565] mb-1">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a5565] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              />
            </div>
            {error && <p className="text-xs text-rose-700">{error}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#c85a17] py-2.5 text-sm font-semibold text-white"
            >
              Update Password
            </button>
          </form>
        )}

        {stage === "DONE" && (
          <div className="space-y-4">
            <p className="text-sm text-[#0f6d52] font-medium">{info}</p>
            <Link
              href="/auth/login"
              className="block w-full rounded-xl bg-[#13202e] py-2.5 text-center text-sm font-semibold text-white"
            >
              Return to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
