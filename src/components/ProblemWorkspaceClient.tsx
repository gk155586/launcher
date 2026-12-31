"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Unlock,
  UserPlus,
} from "lucide-react";
import { formatINR, PROBLEM_STATUS_LABELS } from "@/lib/constants";

interface Props {
  platformConnectionFee: number;
  unlockedExpertIds: string[];
  problem: {
    id: string;
    title: string;
    description: string;
    clarifiedSummary: string | null;
    aiSolution: string | null;
    coordinatorNotes: string | null;
    status: string;
    urgency: string;
    confidentiality: string;
    modePreference: string;
    locality: string | null;
    locationCity: string;
    timeline: string | null;
    needsCoordinatorHelp: boolean;
    requiredSkills: string[];
    category: { id: string; name: string; slug: string };
    subcategory: { name: string } | null;
    user: { id: string; name: string; businessName: string | null; locality: string | null };
    attachments: Array<{
      id: string;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      signedUrl: string;
    }>;
    invites: Array<{
      id: string;
      expertId: string;
      status: string;
      expert: { user: { name: string; locality: string | null } };
    }>;
    proposals: Array<{
      id: string;
      expertId: string;
      estimatedTimeline: string;
      message: string;
      deliverables: string | null;
      status: string;
      expertWhatsappUrl?: string | null;
      expert: {
        id: string;
        headline: string;
        verificationStatus: string;
        user: { id: string; name: string; locality: string | null };
      };
    }>;
    consultations: Array<{
      id: string;
      scheduledFor: string;
      mode: string;
      status: string;
      locationOrLink: string | null;
      expert: { user: { name: string } };
    }>;
    messages: Array<{
      id: string;
      body: string;
      isCoordinatorNote: boolean;
      createdAt: string;
      sender: { id: string; name: string; role: string };
    }>;
  };
  matches: Array<{
    expert: {
      id: string;
      name: string;
      headline: string;
      locality: string | null;
      verificationStatus: string;
      availabilityStatus: string;
      avgRating: number;
      reviewCount: number;
      problemsSolvedCount: number;
    };
    score: number;
    breakdown: { C: number; S: number; L: number; E: number; A: number };
    reasons: string[];
  }>;
  permissions: {
    isOwner: boolean;
    isAdmin: boolean;
    canSubmitProposal: boolean;
  };
}

export default function ProblemWorkspaceClient({
  platformConnectionFee,
  unlockedExpertIds,
  problem,
  matches,
  permissions,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(problem.status);
  const [coordSummary, setCoordSummary] = useState(problem.clarifiedSummary || "");
  const [coordNotes, setCoordNotes] = useState(problem.coordinatorNotes || "");
  const [msgBody, setMsgBody] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [unlockedSet, setUnlockedSet] = useState(() => new Set(unlockedExpertIds));
  const [unlockingExpertId, setUnlockingExpertId] = useState<string | null>(null);

  // Proposal form for experts (zero expert fee)
  const [estimatedTimeline, setEstimatedTimeline] = useState("3–5 days");
  const [proposalMsg, setProposalMsg] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [submittingProp, setSubmittingProp] = useState(false);

  // Booking consultation from accepted proposal
  const [bookingProposalId, setBookingProposalId] = useState<string | null>(null);
  const [bookingExpertId, setBookingExpertId] = useState<string | null>(null);
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    d.setHours(11, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [bookingMode, setBookingMode] = useState<"ONLINE" | "IN_PERSON">("IN_PERSON");

  // Review state
  const [reviewExpertId, setReviewExpertId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);

  const invitedIds = new Set(problem.invites.map((i) => i.expertId));

  async function handleUnlockExpert(expertId: string) {
    setUnlockingExpertId(expertId);
    try {
      const res = await fetch("/api/unlocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expertId, problemId: problem.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setUnlockedSet((prev) => new Set([...prev, expertId]));
        setFeedback(
          `Contact unlocked! Phone: ${data.contact?.phone || "Available on profile"}`
        );
        router.refresh();
      } else {
        setFeedback(data.error || "Unable to unlock contact.");
      }
    } finally {
      setUnlockingExpertId(null);
    }
  }

  async function handleInvite(expertId: string) {
    const res = await fetch(`/api/problems/${problem.id}/invite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expertId }),
    });
    if (res.ok) {
      setFeedback("Expert invited & notified.");
      router.refresh();
    } else {
      const d = await res.json();
      setFeedback(d.error || "Unable to invite.");
    }
  }

  async function handleStatusUpdate(nextStatus?: string) {
    const res = await fetch(`/api/problems/${problem.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus || status,
        ...(permissions.isAdmin
          ? { clarifiedSummary: coordSummary, coordinatorNotes: coordNotes }
          : {}),
      }),
    });
    if (res.ok) {
      if (nextStatus) setStatus(nextStatus);
      setFeedback("Request updated.");
      router.refresh();
    }
  }

  async function handleProposalDecision(
    proposalId: string,
    decision: "ACCEPTED" | "DECLINED"
  ) {
    const res = await fetch(`/api/proposals/${proposalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: decision }),
    });
    if (res.ok) {
      setFeedback(`Response ${decision.toLowerCase()}.`);
      router.refresh();
    }
  }

  async function handleSubmitProposal(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingProp(true);
    try {
      const res = await fetch(`/api/problems/${problem.id}/proposals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proposedFee: 0,
          estimatedTimeline,
          message: proposalMsg,
          deliverables,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback("Response sent to the business owner!");
        setProposalMsg("");
        router.refresh();
      } else {
        setFeedback(data.error || "Unable to submit response.");
      }
    } finally {
      setSubmittingProp(false);
    }
  }

  async function handleBookFromProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingExpertId) return;
    const res = await fetch("/api/consultations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        problemId: problem.id,
        proposalId: bookingProposalId,
        expertId: bookingExpertId,
        scheduledFor: bookingDate,
        mode: bookingMode,
        agenda: `Consultation for: ${problem.title}`,
        whatsappHandoffAllowed: true,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setBookingProposalId(null);
      setBookingExpertId(null);
      setFeedback("Consultation scheduled!");
      router.refresh();
    } else {
      setFeedback(d.error || "Unlock this expert's contact first before scheduling.");
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, body: msgBody }),
      });
      if (res.ok) {
        setMsgBody("");
        router.refresh();
      }
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewExpertId) return;
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        expertId: reviewExpertId,
        problemId: problem.id,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        wouldRecommend: true,
      }),
    });
    if (res.ok) {
      setReviewExpertId(null);
      setReviewTitle("");
      setReviewComment("");
      setFeedback("Thank you! Verified review published.");
      router.refresh();
    } else {
      const d = await res.json();
      setFeedback(d.error || "Unable to post review.");
    }
  }

  return (
    <div className="space-y-8">
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0f6d52] flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* PROBLEM HEADER */}
      <div className="surface-card p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#13202e] px-3 py-1 text-xs font-semibold text-white">
              {PROBLEM_STATUS_LABELS[problem.status] || problem.status}
            </span>
            <span className="rounded-full bg-[#f2ebe0] px-2.5 py-1 text-xs font-semibold text-[#9c420e]">
              Urgency: {problem.urgency}
            </span>
            <span className="rounded-full bg-[#faf8f4] border border-[#e4ddd1] px-2.5 py-1 text-xs font-medium text-[#4a5565]">
              {problem.confidentiality}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(permissions.isOwner || permissions.isAdmin) && (
              <select
                value={status}
                onChange={(e) => handleStatusUpdate(e.target.value)}
                className="rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-2.5 py-1.5 text-xs font-semibold"
              >
                {Object.entries(PROBLEM_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <h1 className="font-display text-2xl font-bold text-[#13202e] sm:text-3xl">
          {problem.title}
        </h1>

        <div className="flex flex-wrap gap-4 text-xs text-[#5e6a78]">
          <span>
            Posted by{" "}
            <Link
              href={`/users/${problem.user.id}`}
              className="font-bold text-[#13202e] hover:text-[#c85a17] hover:underline"
            >
              {problem.user.name}
            </Link>
            {problem.user.businessName ? ` (${problem.user.businessName})` : ""}
          </span>
          <span>•</span>
          <span>
            {problem.category.name}
            {problem.subcategory ? ` → ${problem.subcategory.name}` : ""}
          </span>
          <span>•</span>
          <span>
            {problem.locality || problem.locationCity} ({problem.modePreference})
          </span>
          {problem.timeline && (
            <>
              <span>•</span>
              <span>Timeline: {problem.timeline}</span>
            </>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#13202e] whitespace-pre-line">
          {problem.description}
        </p>

        {problem.requiredSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {problem.requiredSkills.map((sk) => (
              <span
                key={sk}
                className="rounded-md bg-[#faf8f4] border border-[#e4ddd1] px-2.5 py-1 text-xs font-medium text-[#13202e]"
              >
                {sk}
              </span>
            ))}
          </div>
        )}

        {problem.coordinatorNotes && (
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-[#0f6d52]">
            <strong>Platform Support Note:</strong> {problem.coordinatorNotes}
          </div>
        )}

        {problem.attachments.length > 0 && (
          <div className="pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#5e6a78] mb-2">
              Private Attachments
            </h3>
            <div className="flex flex-wrap gap-2">
              {problem.attachments.map((att) => (
                <a
                  key={att.id}
                  href={att.signedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-1.5 text-xs font-medium text-[#13202e] hover:border-[#c85a17]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#c85a17]" />
                  <span>{att.originalName}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ADMIN CLARIFICATION PANEL */}
      {permissions.isAdmin && (
        <div className="surface-card p-6 bg-[#f2ebe0]/50 space-y-3">
          <h2 className="text-sm font-bold text-[#13202e] flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#c85a17]" />
            <span>Admin Clarification &amp; Notes</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              rows={2}
              value={coordSummary}
              onChange={(e) => setCoordSummary(e.target.value)}
              placeholder="Clarified summary..."
              className="rounded-xl border border-[#d9d0c2] bg-white p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={coordNotes}
              onChange={(e) => setCoordNotes(e.target.value)}
              placeholder="Coordinator notes..."
              className="rounded-xl border border-[#d9d0c2] bg-white p-2.5 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => handleStatusUpdate()}
            className="rounded-lg bg-[#13202e] px-4 py-2 text-xs font-semibold text-white"
          >
            Save Admin Note
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {(permissions.isOwner || permissions.isAdmin) && matches.length > 0 && (
            <div className="surface-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#13202e] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#c85a17]" />
                  <span>Best Matching Experts</span>
                </h2>
                <span className="text-[11px] text-[#5e6a78]">
                  Contact unlocks via {formatINR(platformConnectionFee)} platform fee
                </span>
              </div>

              <div className="space-y-3">
                {matches.map((m) => {
                  const alreadyInvited = invitedIds.has(m.expert.id);
                  const isUnlocked = unlockedSet.has(m.expert.id);
                  return (
                    <div
                      key={m.expert.id}
                      className="rounded-xl border border-[#e4ddd1] bg-[#faf8f4]/70 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/experts/${m.expert.id}`}
                            className="text-sm font-bold text-[#13202e] hover:text-[#c85a17] inline-flex items-center gap-1"
                          >
                            <span>{m.expert.name}</span>
                            {m.expert.verificationStatus === "VERIFIED" && (
                              <BadgeCheck className="h-4 w-4 text-[#0f6d52]" />
                            )}
                          </Link>
                          <p className="text-xs text-[#4a5565]">{m.expert.headline}</p>
                        </div>

                        <div className="text-right">
                          <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-[#0f6d52]">
                            {m.score}% Match
                          </span>
                          <div className="mt-1 text-[11px] font-semibold text-[#0f6d52]">
                            {m.expert.problemsSolvedCount} solved •{" "}
                            {m.expert.reviewCount > 0 ? `${m.expert.avgRating}/5` : "New"}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[11px] text-[#4a5565]">
                        {m.reasons.map((r, i) => (
                          <span
                            key={i}
                            className="rounded-md bg-white border border-[#e4ddd1] px-2 py-0.5"
                          >
                            {r}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-[#5e6a78]">
                          Field {m.breakdown.C}% • Skills {m.breakdown.S}% • Location {m.breakdown.L}%
                        </span>

                        <div className="flex flex-wrap gap-2">
                          {alreadyInvited ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6d52]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Invited</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleInvite(m.expert.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#13202e] bg-white px-3 py-1.5 text-xs font-semibold text-[#13202e] hover:bg-[#f2ebe0]"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              <span>Invite</span>
                            </button>
                          )}

                          {isUnlocked ? (
                            <Link
                              href={`/experts/${m.expert.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0f6d52] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>View Contact</span>
                            </Link>
                          ) : (
                            permissions.isOwner && (
                              <button
                                type="button"
                                onClick={() => handleUnlockExpert(m.expert.id)}
                                disabled={unlockingExpertId === m.expert.id}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#c85a17] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a94910]"
                              >
                                <Unlock className="h-3.5 w-3.5" />
                                <span>
                                  Unlock ({formatINR(platformConnectionFee)})
                                </span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* EXPERT RESPONSE FORM (NO EXPERT FEE) */}
          {permissions.canSubmitProposal && (
            <div className="surface-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#13202e]">
                Send Your Approach &amp; Availability
              </h2>
              <form onSubmit={handleSubmitProposal} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4a5565] mb-1">
                    Estimated Timeline
                  </label>
                  <input
                    type="text"
                    required
                    value={estimatedTimeline}
                    onChange={(e) => setEstimatedTimeline(e.target.value)}
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4a5565] mb-1">
                    How You Will Solve This *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={proposalMsg}
                    onChange={(e) => setProposalMsg(e.target.value)}
                    placeholder="Explain your approach, relevant Nanded experience, and next steps..."
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4a5565] mb-1">
                    Expected Deliverables (Optional)
                  </label>
                  <input
                    type="text"
                    value={deliverables}
                    onChange={(e) => setDeliverables(e.target.value)}
                    placeholder="e.g. Site walkthrough, checklist, license guidance"
                    className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingProp}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0f6d52] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  {submittingProp && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Send Response</span>
                </button>
              </form>
            </div>
          )}

          {/* EXPERT RESPONSES */}
          <div className="surface-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#13202e]">
              Expert Responses ({problem.proposals.length})
            </h2>
            {problem.proposals.length === 0 ? (
              <p className="text-sm text-[#5e6a78]">
                No responses yet. Invite matched specialists or unlock an expert directly.
              </p>
            ) : (
              <div className="space-y-4">
                {problem.proposals.map((pr) => {
                  const isUnlocked = unlockedSet.has(pr.expert.id);
                  return (
                    <div
                      key={pr.id}
                      className="rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/experts/${pr.expert.id}`}
                            className="text-sm font-bold text-[#13202e] hover:text-[#c85a17]"
                          >
                            {pr.expert.user.name}
                          </Link>
                          <p className="text-xs text-[#5e6a78]">{pr.expert.headline}</p>
                        </div>
                        <span className="text-xs font-semibold text-[#13202e]">
                          {pr.estimatedTimeline}
                        </span>
                      </div>

                      <p className="text-sm text-[#13202e]">{pr.message}</p>
                      {pr.deliverables && (
                        <p className="text-xs text-[#4a5565]">
                          <strong>Deliverables:</strong> {pr.deliverables}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e4ddd1]">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            pr.status === "ACCEPTED"
                              ? "bg-emerald-100 text-[#0f6d52]"
                              : pr.status === "DECLINED"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          Status: {pr.status}
                        </span>

                        <div className="flex flex-wrap gap-2">
                          {(permissions.isOwner || permissions.isAdmin) &&
                            pr.status === "PENDING" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleProposalDecision(pr.id, "ACCEPTED")}
                                  className="rounded-lg bg-[#0f6d52] px-3 py-1.5 text-xs font-semibold text-white"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleProposalDecision(pr.id, "DECLINED")}
                                  className="rounded-lg border border-[#d9d0c2] bg-white px-3 py-1.5 text-xs font-semibold text-[#4a5565]"
                                >
                                  Decline
                                </button>
                              </>
                            )}

                          {permissions.isOwner && !isUnlocked && (
                            <button
                              type="button"
                              onClick={() => handleUnlockExpert(pr.expert.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#c85a17] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>Unlock Contact ({formatINR(platformConnectionFee)})</span>
                            </button>
                          )}

                          {permissions.isOwner && isUnlocked && pr.status === "ACCEPTED" && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingProposalId(pr.id);
                                  setBookingExpertId(pr.expert.id);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#13202e] px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                <Calendar className="h-3.5 w-3.5" />
                                <span>Schedule Session</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setReviewExpertId(pr.expert.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                              >
                                <Star className="h-3.5 w-3.5" />
                                <span>Leave Review</span>
                              </button>
                            </>
                          )}

                          {isUnlocked && pr.expertWhatsappUrl && (
                            <a
                              href={pr.expertWhatsappUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {bookingExpertId && (
              <form
                onSubmit={handleBookFromProposal}
                className="rounded-xl border border-[#13202e] bg-[#f2ebe0]/60 p-4 space-y-3"
              >
                <h3 className="text-sm font-bold text-[#13202e]">
                  Schedule Session
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="datetime-local"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    required
                    className="rounded-lg border border-[#d9d0c2] bg-white px-3 py-2 text-xs"
                  />
                  <select
                    value={bookingMode}
                    onChange={(e) =>
                      setBookingMode(e.target.value as "ONLINE" | "IN_PERSON")
                    }
                    className="rounded-lg border border-[#d9d0c2] bg-white px-3 py-2 text-xs"
                  >
                    <option value="IN_PERSON">In-person (Nanded)</option>
                    <option value="ONLINE">Online Call</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#c85a17] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Confirm Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingExpertId(null)}
                    className="rounded-lg border border-[#d9d0c2] bg-white px-4 py-2 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {reviewExpertId && (
              <form
                onSubmit={handleSubmitReview}
                className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-3"
              >
                <h3 className="text-sm font-bold text-[#13202e]">
                  Submit Real Client Review
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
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
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Review headline..."
                    className="rounded-lg border border-[#d9d0c2] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how this specialist helped..."
                  className="w-full rounded-lg border border-[#d9d0c2] bg-white p-2.5 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0f6d52] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Publish Review
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewExpertId(null)}
                    className="rounded-lg border border-[#d9d0c2] bg-white px-4 py-2 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* FOLLOW-UP WORKSPACE */}
        <div className="lg:col-span-5 space-y-6">
          <div className="surface-card p-6 flex flex-col h-[520px]">
            <div className="border-b border-[#e4ddd1] pb-3">
              <h2 className="text-base font-bold text-[#13202e]">
                Live Follow-Up Workspace
              </h2>
              <p className="text-xs text-[#5e6a78]">
                Messages update in real time between you and invited Experts.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {problem.messages.length === 0 ? (
                <p className="text-center text-xs text-[#5e6a78] py-8">
                  Start the conversation here to coordinate details.
                </p>
              ) : (
                problem.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-3 text-xs ${
                      m.isCoordinatorNote
                        ? "bg-amber-50 border border-amber-200"
                        : "bg-[#faf8f4] border border-[#e4ddd1]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-[#13202e]">
                        {m.sender.name}
                        {m.isCoordinatorNote && " (Support)"}
                      </span>
                      <span className="text-[10px] text-[#7c8591]">
                        {new Date(m.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <p className="text-[#13202e] leading-relaxed">{m.body}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="border-t border-[#e4ddd1] pt-3 flex gap-2"
            >
              <input
                type="text"
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs focus:border-[#c85a17] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingMsg}
                className="inline-flex items-center gap-1 rounded-xl bg-[#13202e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#c85a17]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
