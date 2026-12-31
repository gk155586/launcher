"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  FileText,
  FolderPlus,
  History,
  IndianRupee,
  Save,
  ShieldCheck,
  Users,
} from "lucide-react";
import { formatINR } from "@/lib/constants";
import { VerificationBadge } from "./VerificationBadge";
import { SlidingTaskbar } from "./SlidingNav";

interface AdminProps {
  setting: {
    platformConnectionFee: number;
    feeDescription: string;
  };
  metrics: {
    verifiedExperts: number;
    registeredUsers: number;
    submittedProblems: number;
    successfulConnections: number;
    completedConsultations: number;
    totalPlatformRevenue: number;
  };
  experts: Array<{
    id: string;
    name: string;
    email: string;
    locality: string | null;
    headline: string;
    qualifications: string;
    licences: string | null;
    verificationStatus: string;
    verificationScope: string | null;
    isFeatured: boolean;
    categoryName: string;
    documents: Array<{
      id: string;
      docType: string;
      title: string;
      fileName: string;
      signedUrl: string;
    }>;
  }>;
  problems: Array<{
    id: string;
    title: string;
    status: string;
    urgency: string;
    needsCoordinatorHelp: boolean;
    categoryName: string;
    userName: string;
    businessName: string | null;
    proposalCount: number;
    inviteCount: number;
  }>;
  reports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    details: string;
    status: string;
    reporterName: string;
    createdAt: string;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    title: string;
    comment: string;
    isModeratedHidden: boolean;
    userName: string;
    expertName: string;
  }>;
  unlocks: Array<{
    id: string;
    invoiceNumber: string;
    amountPaid: number;
    status: string;
    paidAt: string;
    userName: string;
    expertName: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    expertCount: number;
    problemCount: number;
    subcategoryCount: number;
  }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    businessName: string | null;
    locality: string | null;
    isActive: boolean;
    emailVerified: boolean;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    actorName: string | null;
    metadataJson: string | null;
    createdAt: string;
  }>;
}

export default function AdminDashboardClient({
  setting,
  metrics,
  experts,
  problems,
  reports,
  reviews,
  unlocks,
  categories,
  users,
  auditLogs,
}: AdminProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "VERIFICATION" | "PROBLEMS" | "SAFETY" | "UNLOCKS" | "CATEGORIES" | "GOVERNANCE"
  >("VERIFICATION");
  const [notice, setNotice] = useState<string | null>(null);

  // Single Admin-Managed Platform Fee
  const [feeInput, setFeeInput] = useState(String(setting.platformConnectionFee));
  const [feeDesc, setFeeDesc] = useState(setting.feeDescription);
  const [savingFee, setSavingFee] = useState(false);

  const [scopes, setScopes] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const e of experts) {
      init[e.id] =
        e.verificationScope ||
        `Identity & ${e.qualifications.split(",")[0]} Verified`;
    }
    return init;
  });

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [subParentId, setSubParentId] = useState(categories[0]?.id || "");
  const [newSubName, setNewSubName] = useState("");

  async function handleSavePlatformFee(e: React.FormEvent) {
    e.preventDefault();
    setSavingFee(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platformConnectionFee: Number(feeInput),
          feeDescription: feeDesc,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotice(
          `Single Platform Unlock Fee updated live to ${formatINR(data.setting.platformConnectionFee)} across the entire website!`
        );
        router.refresh();
      } else {
        setNotice(data.error || "Unable to update platform fee.");
      }
    } finally {
      setSavingFee(false);
    }
  }

  async function handleVerifyAction(
    expertId: string,
    verificationStatus: "UNDER_REVIEW" | "VERIFIED" | "REJECTED"
  ) {
    const res = await fetch(`/api/admin/experts/${expertId}/verification`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verificationStatus,
        verificationScope: scopes[expertId] || "Identity & Credentials Checked",
        notes: `Reviewed by Admin (${verificationStatus}).`,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice(`Expert updated to ${verificationStatus} (live broadcast sent).`);
      router.refresh();
    } else {
      setNotice(data.error || "Unable to update verification.");
    }
  }

  async function handleReportAction(
    reportId: string,
    status: "INVESTIGATING" | "RESOLVED" | "DISMISSED"
  ) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId,
        status,
        resolutionNotes: `Handled by Admin (${status}).`,
      }),
    });
    if (res.ok) {
      setNotice(`Report marked ${status}.`);
      router.refresh();
    }
  }

  async function handleModerateReview(reviewId: string, hideReview: boolean) {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, hideReview }),
    });
    if (res.ok) {
      setNotice(hideReview ? "Review hidden." : "Review restored.");
      router.refresh();
    }
  }

  async function handleToggleUser(userId: string, isActive: boolean) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    const d = await res.json();
    if (res.ok) {
      setNotice(`User ${isActive ? "activated" : "suspended"}.`);
      router.refresh();
    } else {
      setNotice(d.error || "Unable to update user.");
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName, description: newCatDesc }),
    });
    if (res.ok) {
      setNewCatName("");
      setNewCatDesc("");
      setNotice("New category added.");
      router.refresh();
    }
  }

  async function handleAddSubcategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: subParentId,
        subcategoryName: newSubName,
        name: newSubName,
        description: newSubName,
      }),
    });
    if (res.ok) {
      setNewSubName("");
      setNotice("Subcategory added.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e4ddd1] pb-5 animate-text-rise">
        <span className="text-xs font-bold uppercase tracking-wider text-[#c85a17]">
          Single Unique Nanded Admin
        </span>
        <h1 className="font-display mt-1 text-2xl font-bold text-[#13202e] sm:text-3xl">
          Launcher Admin Desk
        </h1>
        <p className="mt-1 text-xs text-[#5e6a78]">
          Set the single platform unlock fee, verify real experts, oversee problems, and monitor live platform unlocks.
        </p>
      </div>

      {/* LIVE SINGLE PLATFORM FEE MANAGER */}
      <form
        onSubmit={handleSavePlatformFee}
        className="surface-card p-6 bg-gradient-to-r from-[#13202e] to-[#1f3247] text-white space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Single Website-Wide Platform Fee
            </span>
            <h2 className="font-heading text-xl font-bold">
              Manage Expert Contact Unlock Fee (Currently {formatINR(setting.platformConnectionFee)})
            </h2>
            <p className="text-xs text-[#c6ced9]">
              Experts never charge consultation fees on Launcher. Updating this single INR amount updates every User page in real time.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-12 items-end">
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-amber-200 mb-1">
              Platform Fee (₹ INR)
            </label>
            <input
              type="number"
              min={0}
              max={50000}
              required
              value={feeInput}
              onChange={(e) => setFeeInput(e.target.value)}
              className="w-full rounded-xl border border-white/20 bg-white px-3.5 py-2.5 text-sm font-bold text-[#13202e]"
            />
          </div>
          <div className="sm:col-span-6">
            <label className="block text-xs font-semibold text-amber-200 mb-1">
              Fee Description Shown to Users
            </label>
            <input
              type="text"
              required
              value={feeDesc}
              onChange={(e) => setFeeDesc(e.target.value)}
              className="w-full rounded-xl border border-white/20 bg-white px-3.5 py-2.5 text-sm text-[#13202e]"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingFee}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 px-4 text-sm font-bold text-[#13202e] hover:bg-amber-300"
            >
              <Save className="h-4 w-4" />
              <span>{savingFee ? "Saving..." : "Apply Fee Live"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* 100% REAL DB KPIS */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Verified Experts", val: metrics.verifiedExperts },
          { label: "Gmail-Verified Users", val: metrics.registeredUsers },
          { label: "Live Problems", val: metrics.submittedProblems },
          { label: "Contact Unlocks", val: metrics.successfulConnections },
          { label: "Solved Sessions", val: metrics.completedConsultations },
          { label: "Platform Fee Revenue", val: formatINR(metrics.totalPlatformRevenue) },
        ].map((k) => (
          <div key={k.label} className="surface-card p-4">
            <div className="text-[11px] font-medium text-[#5e6a78]">{k.label}</div>
            <div className="mt-1 text-xl font-bold text-[#13202e]">{k.val}</div>
          </div>
        ))}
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
            { key: "VERIFICATION", label: `Expert Verification (${experts.length})` },
            { key: "PROBLEMS", label: `Problems (${problems.length})` },
            { key: "UNLOCKS", label: `Platform Unlocks (${unlocks.length})` },
            { key: "SAFETY", label: `Safety & Reviews (${reports.length})` },
            { key: "CATEGORIES", label: `Categories (${categories.length})` },
            { key: "GOVERNANCE", label: `Users & Audit (${users.length})` },
          ]}
        />
      </div>

      {tab === "VERIFICATION" && (
        <div className="space-y-4">
          {experts.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-[#5e6a78]">
              No experts have registered yet. When real experts verify Gmail and submit credentials, they appear here in real time.
            </div>
          ) : (
            experts.map((exp) => (
              <div key={exp.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#13202e]">{exp.name}</h2>
                      <span className="text-xs font-semibold text-[#c85a17]">
                        {exp.categoryName}
                      </span>
                    </div>
                    <p className="text-xs text-[#4a5565]">{exp.headline}</p>
                    <p className="mt-1 text-xs text-[#5e6a78]">
                      Qualifications: <strong className="text-[#13202e]">{exp.qualifications}</strong>
                      {exp.licences ? ` • Licences: ${exp.licences}` : ""}
                    </p>
                  </div>

                  <VerificationBadge
                    status={exp.verificationStatus}
                    scope={exp.verificationScope}
                  />
                </div>

                {exp.documents.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {exp.documents.map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.signedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-2.5 py-1 text-xs font-medium text-[#13202e] hover:border-[#c85a17]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#c85a17]" />
                        <span>
                          {doc.title} ({doc.docType})
                        </span>
                      </a>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#e4ddd1]">
                  <input
                    type="text"
                    value={scopes[exp.id] || ""}
                    onChange={(e) =>
                      setScopes((prev) => ({ ...prev, [exp.id]: e.target.value }))
                    }
                    placeholder="Exact verification scope..."
                    className="flex-1 rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-1.5 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerifyAction(exp.id, "UNDER_REVIEW")}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                    >
                      Under Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyAction(exp.id, "VERIFIED")}
                      className="rounded-lg bg-[#0f6d52] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Approve &amp; Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyAction(exp.id, "REJECTED")}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "PROBLEMS" && (
        <div className="space-y-3">
          {problems.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-[#5e6a78]">
              No problems submitted yet.
            </div>
          ) : (
            problems.map((p) => (
              <div
                key={p.id}
                className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full bg-[#13202e] px-2.5 py-0.5 font-semibold text-white">
                      {p.status}
                    </span>
                    <span className="rounded-full bg-[#f2ebe0] px-2.5 py-0.5 font-semibold text-[#9c420e]">
                      {p.urgency}
                    </span>
                    {p.needsCoordinatorHelp && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                        Coordinator Help Requested
                      </span>
                    )}
                    <span className="text-[#5e6a78]">{p.categoryName}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-[#13202e]">{p.title}</h3>
                  <p className="text-xs text-[#5e6a78]">
                    By {p.userName} • {p.inviteCount} invites • {p.proposalCount} responses
                  </p>
                </div>
                <Link
                  href={`/problems/${p.id}`}
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[#13202e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#c85a17]"
                >
                  <span>Coordinate</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "UNLOCKS" && (
        <div className="surface-card overflow-x-auto p-5">
          {unlocks.length === 0 ? (
            <p className="text-sm text-[#5e6a78]">
              No platform contact unlocks recorded yet.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e4ddd1] text-[#5e6a78]">
                  <th className="py-2 pr-4">Invoice</th>
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">Expert Unlocked</th>
                  <th className="py-2 pr-4">Platform Fee Paid</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4ddd1]">
                {unlocks.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-mono">{u.invoiceNumber}</td>
                    <td className="py-2.5 pr-4">{u.userName}</td>
                    <td className="py-2.5 pr-4">{u.expertName}</td>
                    <td className="py-2.5 pr-4 font-bold text-[#0f6d52]">
                      {formatINR(u.amountPaid)}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{u.status}</td>
                    <td className="py-2.5 text-[#5e6a78]">
                      {new Date(u.paidAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "SAFETY" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#13202e]">
              Safety Reports ({reports.length})
            </h2>
            {reports.length === 0 ? (
              <p className="text-xs text-[#5e6a78]">No reports filed.</p>
            ) : (
              reports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex justify-between font-bold text-[#13202e]">
                    <span>
                      [{r.targetType}] {r.reason}
                    </span>
                    <span className="text-[#c85a17]">{r.status}</span>
                  </div>
                  <p className="text-[#4a5565]">{r.details}</p>
                  <div className="text-[11px] text-[#5e6a78]">By {r.reporterName}</div>
                  {r.status !== "RESOLVED" && r.status !== "DISMISSED" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleReportAction(r.id, "RESOLVED")}
                        className="rounded-lg bg-[#0f6d52] px-2.5 py-1 text-white font-semibold"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReportAction(r.id, "DISMISSED")}
                        className="rounded-lg border border-[#d9d0c2] bg-white px-2.5 py-1"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#13202e]">
              Real Client Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-xs text-[#5e6a78]">No reviews yet.</p>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex justify-between font-bold text-[#13202e]">
                    <span>
                      {rev.title} ({rev.rating}/5)
                    </span>
                    <span>{rev.isModeratedHidden ? "HIDDEN" : "PUBLISHED"}</span>
                  </div>
                  <p className="text-[#4a5565]">{rev.comment}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#5e6a78]">
                      {rev.userName} → {rev.expertName}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleModerateReview(rev.id, !rev.isModeratedHidden)
                      }
                      className="rounded-lg border border-[#d9d0c2] bg-white px-2.5 py-1 font-semibold"
                    >
                      {rev.isModeratedHidden ? "Restore" : "Hide"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "CATEGORIES" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 surface-card p-5 space-y-2">
            <h2 className="text-sm font-bold text-[#13202e]">
              Active Categories ({categories.length})
            </h2>
            <div className="divide-y divide-[#e4ddd1]">
              {categories.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-[#13202e]">{c.name}</div>
                    <div className="text-[#5e6a78]">
                      {c.subcategoryCount} subcategories • {c.expertCount} experts •{" "}
                      {c.problemCount} problems
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={handleAddCategory} className="surface-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#13202e]">Add Category</h3>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short description..."
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#13202e] px-4 py-2 text-xs font-semibold text-white"
              >
                Create Category
              </button>
            </form>

            <form onSubmit={handleAddSubcategory} className="surface-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#13202e]">Add Subcategory</h3>
              <select
                value={subParentId}
                onChange={(e) => setSubParentId(e.target.value)}
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subcategory name"
                className="w-full rounded-lg border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#c85a17] px-4 py-2 text-xs font-semibold text-white"
              >
                Add Subcategory
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === "GOVERNANCE" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#13202e] flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#c85a17]" />
              <span>Accounts ({users.length})</span>
            </h2>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#e4ddd1]">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#13202e]">
                      {u.name}{" "}
                      <span className="ml-1 rounded bg-[#f2ebe0] px-1.5 py-0.5 text-[10px]">
                        {u.role}
                      </span>
                      {u.emailVerified && (
                        <span className="ml-1 text-[10px] font-bold text-[#0f6d52]">
                          • Gmail Verified
                        </span>
                      )}
                    </div>
                    <div className="text-[#5e6a78]">
                      {u.email} • {u.locality || "Nanded"}
                    </div>
                  </div>
                  {u.role !== "ADMIN" && (
                    <button
                      type="button"
                      onClick={() => handleToggleUser(u.id, !u.isActive)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        u.isActive
                          ? "border border-rose-200 bg-rose-50 text-rose-800"
                          : "bg-[#0f6d52] text-white"
                      }`}
                    >
                      {u.isActive ? "Suspend" : "Activate"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#13202e] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#0f6d52]" />
              <span>Audit Log ({auditLogs.length})</span>
            </h2>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#e4ddd1]">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-2 text-xs">
                  <div className="flex justify-between font-semibold text-[#13202e]">
                    <span>{log.action}</span>
                    <span className="text-[10px] text-[#7c8591]">
                      {new Date(log.createdAt).toLocaleString("en-IN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5e6a78]">
                    Actor: {log.actorName || "System"} • {log.entityType}:{log.entityId.slice(-6)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
