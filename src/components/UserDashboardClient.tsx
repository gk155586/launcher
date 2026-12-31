"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  PlusCircle,
  Star,
  Unlock,
} from "lucide-react";
import { formatINR, PROBLEM_STATUS_LABELS } from "@/lib/constants";
import { SlidingTaskbar } from "./SlidingNav";

interface UserProblem {
  id: string;
  title: string;
  status: string;
  urgency: string;
  confidentiality: string;
  locality: string | null;
  categoryName: string;
  proposalCount: number;
  inviteCount: number;
  messageCount: number;
  createdAt: string;
}

interface UnlockedExpert {
  id: string;
  expertId: string;
  name: string;
  headline: string;
  categoryName: string;
  locality: string | null;
  amountPaid: number;
  invoiceNumber: string;
  paidAt: string;
  phone: string | null;
  email: string;
  whatsappUrl: string | null;
}

interface UserConsultation {
  id: string;
  expertId: string;
  expertName: string;
  expertHeadline: string;
  problemId: string | null;
  problemTitle: string | null;
  scheduledFor: string;
  mode: string;
  locationOrLink: string | null;
  agenda: string | null;
  status: string;
  whatsappUrl: string | null;
  hasReview: boolean;
}

export default function UserDashboardClient({
  userName,
  businessName,
  platformConnectionFee,
  problems,
  unlockedExperts,
  consultations,
  initialTab = "PROBLEMS",
}: {
  userName: string;
  businessName: string | null;
  platformConnectionFee: number;
  problems: UserProblem[];
  unlockedExperts: UnlockedExpert[];
  consultations: UserConsultation[];
  initialTab?: "PROBLEMS" | "UNLOCKED" | "CONSULTATIONS";
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"PROBLEMS" | "UNLOCKED" | "CONSULTATIONS">(
    initialTab
  );
  const [reviewTarget, setReviewTarget] = useState<UserConsultation | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  async function handleMarkComplete(consultationId: string) {
    const res = await fetch(`/api/consultations/${consultationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    if (res.ok) {
      setNotice("Marked completed! You can now submit a verified review.");
      router.refresh();
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        expertId: reviewTarget.expertId,
        consultationId: reviewTarget.id,
        problemId: reviewTarget.problemId,
        rating,
        title,
        comment,
        wouldRecommend: true,
      }),
    });
    if (res.ok) {
      setReviewTarget(null);
      setTitle("");
      setComment("");
      setNotice("Review published on expert profile!");
      router.refresh();
    } else {
      const d = await res.json();
      setNotice(d.error || "Unable to submit review.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#e4ddd1] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="animate-text-rise">
          <span className="text-xs font-bold uppercase tracking-wider text-[#c85a17]">
            My User Desk
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#13202e] sm:text-3xl">
            {businessName || userName}
          </h1>
          <p className="mt-1 text-xs text-[#5e6a78]">
            Current platform fee to unlock any expert contact:{" "}
            <strong className="text-[#c85a17]">{formatINR(platformConnectionFee)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/experts"
            className="btn-kinetic rounded-xl border border-[#d9d0c2] bg-white px-4 py-2.5 text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
          >
            Find Experts
          </Link>
          <Link
            href="/submit-problem"
            className="btn-kinetic inline-flex items-center gap-1.5 rounded-xl bg-[#c85a17] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#a94910]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Submit New Problem</span>
          </Link>
        </div>
      </div>

      {/* REAL-TIME USER STATS */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Submitted Problems</div>
          <div className="mt-1 text-2xl font-bold text-[#13202e]">{problems.length}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Unlocked Contacts</div>
          <div className="mt-1 text-2xl font-bold text-[#0f6d52]">
            {unlockedExperts.length}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Consultations</div>
          <div className="mt-1 text-2xl font-bold text-[#c85a17]">
            {consultations.length}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Problems Solved</div>
          <div className="mt-1 text-2xl font-bold text-[#13202e]">
            {problems.filter((p) => p.status === "COMPLETED" || p.status === "CLOSED").length}
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-[#0f6d52] flex justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* ELASTIC STRETCHING TABS */}
      <div className="overflow-x-auto pb-1">
        <SlidingTaskbar
          variant="clay"
          activeKey={tab}
          onSelect={(key) => setTab(key as typeof tab)}
          items={[
            { key: "PROBLEMS", label: `My Problems (${problems.length})` },
            { key: "UNLOCKED", label: `Unlocked Contacts (${unlockedExperts.length})` },
            { key: "CONSULTATIONS", label: `Sessions & Reviews (${consultations.length})` },
          ]}
        />
      </div>

      {tab === "PROBLEMS" && (
        <div className="animate-menu-pop space-y-4">
          {problems.length === 0 ? (
            <div className="surface-card p-10 text-center space-y-3">
              <FileText className="mx-auto h-8 w-8 text-[#c85a17]" />
              <h2 className="text-base font-bold text-[#13202e]">
                No problems submitted yet
              </h2>
              <p className="text-sm text-[#4a5565]">
                Describe your challenge in plain words and match with verified Nanded specialists.
              </p>
              <Link
                href="/submit-problem"
                className="btn-kinetic inline-block rounded-xl bg-[#c85a17] px-5 py-2.5 text-xs font-bold text-white"
              >
                Submit First Problem
              </Link>
            </div>
          ) : (
            problems.map((p) => (
              <div
                key={p.id}
                className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#13202e] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {PROBLEM_STATUS_LABELS[p.status] || p.status}
                    </span>
                    <span className="rounded-full bg-[#f2ebe0] px-2.5 py-0.5 text-[11px] font-medium text-[#4a5565]">
                      {p.categoryName}
                    </span>
                    <span className="text-[11px] font-semibold text-[#c85a17]">
                      {p.urgency}
                    </span>
                  </div>
                  <Link
                    href={`/problems/${p.id}`}
                    className="block text-base font-bold text-[#13202e] hover:text-[#c85a17]"
                  >
                    {p.title}
                  </Link>
                  <div className="text-xs text-[#5e6a78]">
                    {p.proposalCount} response(s) • {p.messageCount} message(s) •{" "}
                    {p.locality || "Nanded"}
                  </div>
                </div>

                <Link
                  href={`/problems/${p.id}`}
                  className="btn-kinetic shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#13202e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#c85a17]"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "UNLOCKED" && (
        <div className="space-y-4">
          {unlockedExperts.length === 0 ? (
            <div className="surface-card p-10 text-center space-y-3">
              <Unlock className="mx-auto h-8 w-8 text-[#0f6d52]" />
              <h2 className="text-base font-bold text-[#13202e]">
                No unlocked expert contacts yet
              </h2>
              <p className="text-sm text-[#4a5565]">
                Browse verified professionals and pay the single {formatINR(platformConnectionFee)} platform fee to unlock phone, WhatsApp &amp; email details.
              </p>
              <Link
                href="/experts"
                className="btn-kinetic inline-block rounded-xl bg-[#0f6d52] px-5 py-2.5 text-xs font-bold text-white"
              >
                Browse Verified Experts
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {unlockedExperts.map((ue) => (
                <div key={ue.id} className="surface-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/experts/${ue.expertId}`}
                        className="text-base font-bold text-[#13202e] hover:text-[#c85a17]"
                      >
                        {ue.name}
                      </Link>
                      <p className="text-xs font-semibold text-[#c85a17]">
                        {ue.categoryName} • {ue.locality || "Nanded"}
                      </p>
                      <p className="text-xs text-[#4a5565] mt-0.5">{ue.headline}</p>
                    </div>
                    <span className="font-mono text-[11px] rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-[#0f6d52]">
                      {ue.invoiceNumber}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs border-t border-[#e4ddd1] pt-3">
                    {ue.phone && (
                      <div className="flex items-center gap-2 font-semibold text-[#13202e]">
                        <Phone className="h-3.5 w-3.5 text-[#c85a17]" />
                        <a href={`tel:${ue.phone}`}>{ue.phone}</a>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-[#4a5565]">
                      <Mail className="h-3.5 w-3.5 text-[#13202e]" />
                      <a href={`mailto:${ue.email}`}>{ue.email}</a>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {ue.whatsappUrl && (
                      <a
                        href={ue.whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    <Link
                      href={`/experts/${ue.expertId}`}
                      className="rounded-lg border border-[#e4ddd1] bg-[#faf8f4] px-3 py-1.5 text-xs font-bold text-[#13202e]"
                    >
                      Schedule Session
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "CONSULTATIONS" && (
        <div className="space-y-4">
          {consultations.length === 0 ? (
            <div className="surface-card p-10 text-center text-sm text-[#5e6a78]">
              No sessions scheduled yet.
            </div>
          ) : (
            consultations.map((c) => (
              <div key={c.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0f6d52]">
                        {c.status}
                      </span>
                      <span className="text-xs font-semibold text-[#5e6a78] flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(c.scheduledFor).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[#13202e]">
                      <Link href={`/experts/${c.expertId}`} className="hover:text-[#c85a17]">
                        {c.expertName}
                      </Link>
                      <span className="ml-2 text-xs font-normal text-[#5e6a78]">
                        ({c.mode})
                      </span>
                    </h3>
                    <p className="text-xs text-[#4a5565]">{c.agenda}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#e4ddd1] pt-3">
                  {c.whatsappUrl && (
                    <a
                      href={c.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {c.status === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => handleMarkComplete(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0f6d52] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Mark Problem Solved</span>
                    </button>
                  )}
                  {c.status === "COMPLETED" && !c.hasReview && (
                    <button
                      type="button"
                      onClick={() => setReviewTarget(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
                    >
                      <Star className="h-3.5 w-3.5" />
                      <span>Leave Real Review</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          {reviewTarget && (
            <form
              onSubmit={handleSubmitReview}
              className="surface-card border-amber-300 bg-amber-50/70 p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#13202e]">
                Review {reviewTarget.expertName}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="rounded-lg border border-[#d9d0c2] bg-white px-3 py-2 text-xs"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Headline of your feedback..."
                  className="rounded-lg border border-[#d9d0c2] bg-white px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={2}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how this specialist helped..."
                className="w-full rounded-lg border border-[#d9d0c2] bg-white p-2.5 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f6d52] px-4 py-2 text-xs font-bold text-white"
                >
                  Publish Review
                </button>
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="rounded-lg border border-[#d9d0c2] bg-white px-4 py-2 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
