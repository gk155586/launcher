"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Flag,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Unlock,
} from "lucide-react";
import { formatINR } from "@/lib/constants";

interface UserProblemOption {
  id: string;
  title: string;
}

export default function ExpertDetailActions({
  expertId,
  expertName,
  platformConnectionFee,
  contactUnlocked,
  contactPhone,
  contactEmail,
  whatsappUrl,
  supportedModes,
  isSignedIn,
  userProblems,
}: {
  expertId: string;
  expertName: string;
  platformConnectionFee: number;
  contactUnlocked: boolean;
  contactPhone: string | null;
  contactEmail: string | null;
  whatsappUrl: string | null;
  supportedModes: string[];
  isSignedIn: boolean;
  userProblems: UserProblemOption[];
}) {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(contactUnlocked);
  const [revealedContact, setRevealedContact] = useState({
    phone: contactPhone,
    email: contactEmail,
    whatsappUrl,
  });
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [invoiceRef, setInvoiceRef] = useState<string | null>(null);

  const [scheduledFor, setScheduledFor] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    d.setHours(11, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [mode, setMode] = useState<"ONLINE" | "IN_PERSON">(
    supportedModes.includes("IN_PERSON") ? "IN_PERSON" : "ONLINE"
  );
  const [problemId, setProblemId] = useState("");
  const [agenda, setAgenda] = useState("");
  const [loadingBook, setLoadingBook] = useState(false);
  const [bookMsg, setBookMsg] = useState<string | null>(null);
  const [bookErr, setBookErr] = useState<string | null>(null);

  const [inviteProblemId, setInviteProblemId] = useState(userProblems[0]?.id || "");
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  async function handleUnlockContact() {
    setUnlocking(true);
    setUnlockError(null);
    try {
      const res = await fetch("/api/unlocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expertId,
          problemId: problemId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUnlockError(data.error || "Unable to unlock contact.");
      } else {
        setUnlocked(true);
        setRevealedContact({
          phone: data.contact?.phone || null,
          email: data.contact?.email || null,
          whatsappUrl: data.contact?.whatsappUrl || null,
        });
        setInvoiceRef(data.unlock?.invoiceNumber || null);
        router.refresh();
      }
    } catch {
      setUnlockError("Network error while unlocking contact.");
    } finally {
      setUnlocking(false);
    }
  }

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setLoadingBook(true);
    setBookErr(null);
    setBookMsg(null);
    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expertId,
          problemId: problemId || null,
          scheduledFor,
          mode,
          agenda,
          whatsappHandoffAllowed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookErr(data.error || "Unable to submit consultation request.");
      } else {
        setBookMsg("Consultation request sent! Check your User Desk for confirmation.");
        setAgenda("");
        router.refresh();
      }
    } catch {
      setBookErr("Network error while requesting consultation.");
    } finally {
      setLoadingBook(false);
    }
  }

  async function handleInvite() {
    if (!inviteProblemId) return;
    setInviteStatus("Sending invite...");
    const res = await fetch(`/api/problems/${inviteProblemId}/invite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expertId }),
    });
    if (res.ok) {
      setInviteStatus("Invited! Expert notified.");
    } else {
      const d = await res.json();
      setInviteStatus(d.error || "Could not send invite.");
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "EXPERT",
        targetId: expertId,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportMsg("Report submitted to the Launcher admin.");
      setReportReason("");
      setReportDetails("");
    } else {
      const d = await res.json();
      setReportMsg(d.error || "Unable to submit report.");
    }
  }

  if (!isSignedIn) {
    return (
      <div className="surface-card overflow-hidden shadow-lg">
        <div className="bg-gradient-to-br from-[#13202e] to-[#23384f] p-5 text-white space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold">
              <Lock className="h-3 w-3 text-amber-300" />
              <span>Contact Locked</span>
            </span>
            <span className="text-xs font-bold text-emerald-300">₹0 Expert Fee</span>
          </div>
          <div className="font-heading text-3xl font-extrabold">
            {formatINR(platformConnectionFee)}
            <span className="ml-2 text-xs font-medium text-[#c6ced9]">
              One-time unlock
            </span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <ul className="space-y-2 text-xs font-semibold text-[#13202e]">
            <li className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#c85a17]" />
              <span>Direct Phone Number</span>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>Instant WhatsApp Chat</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#13202e]" />
              <span>Verified Gmail &amp; Session Booking</span>
            </li>
          </ul>

          <div className="flex flex-col gap-2">
            <Link
              href={`/auth/login?next=/experts/${expertId}`}
              className="btn-kinetic w-full rounded-xl bg-[#c85a17] py-3 text-center text-sm font-bold text-white hover:bg-[#a94910]"
            >
              Sign In &amp; Unlock ({formatINR(platformConnectionFee)})
            </Link>
            <Link
              href="/auth/register"
              className="btn-kinetic w-full rounded-xl border border-[#e4ddd1] py-2.5 text-center text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
            >
              New User? Verify Gmail Once
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* CONTACT UNLOCK CARD */}
      <div className="surface-card overflow-hidden shadow-lg">
        {!unlocked ? (
          <>
            <div className="bg-gradient-to-br from-[#13202e] to-[#23384f] p-5 text-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold">
                  <Lock className="h-3 w-3 text-amber-300" />
                  <span>Contact Locked</span>
                </span>
                <span className="text-xs font-bold text-emerald-300">₹0 Expert Fee</span>
              </div>
              <div className="font-heading text-3xl font-extrabold">
                {formatINR(platformConnectionFee)}
                <span className="ml-2 text-xs font-medium text-[#c6ced9]">
                  Platform Fee
                </span>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <ul className="space-y-2 text-xs font-semibold text-[#13202e]">
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-[#c85a17]" />
                  <span>Direct Phone Number</span>
                </li>
                <li className="flex items-center gap-2">
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Instant WhatsApp Chat</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#13202e]" />
                  <span>Verified Gmail Address</span>
                </li>
              </ul>

              {unlockError && (
                <div className="animate-menu-pop rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
                  {unlockError}
                </div>
              )}

              <button
                type="button"
                onClick={handleUnlockContact}
                disabled={unlocking}
                className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#c85a17] py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#a94910] disabled:opacity-60"
              >
                {unlocking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Unlock className="h-4 w-4" />
                )}
                <span>
                  Pay {formatINR(platformConnectionFee)} &amp; Unlock Contact
                </span>
              </button>
            </div>
          </>
        ) : (
          <div className="p-5 space-y-4 animate-menu-pop">
            <div className="flex items-center justify-between border-b border-[#e4ddd1] pb-3">
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f6d52]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Contact Unlocked</span>
              </div>
              {invoiceRef && (
                <span className="font-mono text-[11px] text-[#5e6a78]">
                  {invoiceRef}
                </span>
              )}
            </div>

            <div className="space-y-2 text-sm">
              {revealedContact.phone && (
                <a
                  href={`tel:${revealedContact.phone}`}
                  className="flex items-center gap-2.5 rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-3 font-semibold text-[#13202e] hover:border-[#c85a17]"
                >
                  <Phone className="h-4 w-4 text-[#c85a17]" />
                  <span>{revealedContact.phone}</span>
                </a>
              )}
              {revealedContact.email && (
                <a
                  href={`mailto:${revealedContact.email}`}
                  className="flex items-center gap-2.5 rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-3 font-semibold text-[#13202e] hover:border-[#c85a17]"
                >
                  <Mail className="h-4 w-4 text-[#13202e]" />
                  <span className="truncate">{revealedContact.email}</span>
                </a>
              )}
              {revealedContact.whatsappUrl && (
                <a
                  href={revealedContact.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Message on WhatsApp</span>
                </a>
              )}
            </div>

            {/* BOOK SESSION ONCE UNLOCKED */}
            <form onSubmit={handleBook} className="pt-3 border-t border-[#e4ddd1] space-y-3">
              <h3 className="text-sm font-bold text-[#13202e] flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#c85a17]" />
                <span>Schedule Session (No Extra Expert Fee)</span>
              </h3>

              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                required
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
              />

              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as "ONLINE" | "IN_PERSON")}
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
              >
                {supportedModes.includes("IN_PERSON") && (
                  <option value="IN_PERSON">In-person (Nanded)</option>
                )}
                {supportedModes.includes("ONLINE") && (
                  <option value="ONLINE">Online Call / Video</option>
                )}
              </select>

              {userProblems.length > 0 && (
                <select
                  value={problemId}
                  onChange={(e) => setProblemId(e.target.value)}
                  className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
                >
                  <option value="">Link to a Problem (Optional)</option>
                  {userProblems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}

              <textarea
                rows={2}
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                required
                placeholder="Briefly state your discussion goal..."
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] p-2.5 text-xs"
              />

              {bookErr && <p className="text-xs text-rose-700">{bookErr}</p>}
              {bookMsg && <p className="text-xs font-semibold text-[#0f6d52]">{bookMsg}</p>}

              <button
                type="submit"
                disabled={loadingBook}
                className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#13202e] py-2.5 text-xs font-bold text-white"
              >
                {loadingBook ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>Request Session Time</span>
              </button>
            </form>
          </div>
        )}
      </div>

      {userProblems.length > 0 && (
        <div className="surface-card p-4 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-[#5e6a78]">
            Invite to Problem
          </h4>
          <select
            value={inviteProblemId}
            onChange={(e) => setInviteProblemId(e.target.value)}
            className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-2.5 py-2 text-xs"
          >
            {userProblems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleInvite}
            className="btn-kinetic w-full rounded-lg border border-[#13202e] py-2 text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
          >
            Invite {expertName}
          </button>
          {inviteStatus && <p className="text-xs text-[#0f6d52]">{inviteStatus}</p>}
        </div>
      )}

      <div className="surface-card p-4">
        <button
          type="button"
          onClick={() => setShowReport(!showReport)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5e6a78] hover:text-rose-700"
        >
          <Flag className="h-3.5 w-3.5" />
          <span>Report an accuracy or safety concern</span>
        </button>

        {showReport && (
          <form onSubmit={handleReport} className="mt-3 space-y-2">
            <input
              type="text"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Reason..."
              required
              className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Explain what happened..."
              required
              className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] p-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#13202e] px-3 py-1.5 text-xs font-bold text-white"
            >
              Submit Report
            </button>
            {reportMsg && <p className="text-xs text-[#0f6d52]">{reportMsg}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
