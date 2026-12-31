import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Reveal } from "@/components/MotionPrimitives";
import { VerificationPipelineDiagram } from "@/components/VisualDiagrams";

import { BrandLogo } from "@/components/BrandLogo";

export default async function BecomeExpertPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#faf8f4]">
      <header className="border-b border-[#e4ddd1] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-3 text-xs font-bold">
            <Link href="/expert-desk/login" className="text-[#13202e] hover:text-[#0f6d52] transition-colors">
              Expert Sign In
            </Link>
            <Link
              href="/expert-desk/register"
              className="btn-kinetic rounded-xl bg-[#0f6d52] px-4 py-2 text-white"
            >
              Verify Gmail &amp; Register
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <Reveal className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0f6d52]">
            Nanded Expert Desk • Pilot Cohort
          </span>
          <h1 className="font-display text-4xl font-bold text-[#13202e] sm:text-5xl leading-tight">
            Reach local businesses who actually need your skill.
          </h1>
          <p className="text-lg text-[#4a5565] leading-relaxed">
            Create your individual public expert page, verify your credentials once, and receive structured Nanded enquiries in your own private Expert Desk.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={user?.role === "EXPERT" ? "/expert-desk" : "/expert-desk/register"}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0f6d52] px-6 py-3.5 text-base font-bold text-white hover:bg-[#0b543f]"
            >
              <span>
                {user?.role === "EXPERT" ? "Open Expert Desk" : "Join as an Expert"}
              </span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/expert-desk/login"
              className="rounded-2xl border-2 border-[#13202e] bg-white px-6 py-3.5 text-base font-bold text-[#13202e] hover:bg-[#f2ebe0]"
            >
              Expert Sign In
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-3xl border border-[#e4ddd1] shadow-lg">
          <img
            src="/images/verified-trust.jpg"
            alt="Verified Nanded expert consultation"
            className="w-full h-auto object-cover"
          />
        </div>
      </Reveal>

      <Reveal>
        <VerificationPipelineDiagram />
      </Reveal>

      <Reveal className="surface-card p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#13202e]">
          Simple Rules for Experts
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 text-base text-[#4a5565]">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#0f6d52]" />
            <span>Zero platform listing charges or commission deductions from experts—clients pay one platform unlock fee set by Admin.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#0f6d52]" />
            <span>Phone, WhatsApp, and Gmail stay hidden publicly until a client pays the platform unlock fee.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#0f6d52]" />
            <span>Dedicated Expert Desk separates your enquiries, calendar, and credentials cleanly.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#0f6d52]" />
            <span>Aim to respond to matched requests within 24 hours.</span>
          </div>
        </div>
      </Reveal>
      </div>
    </div>
  );
}
