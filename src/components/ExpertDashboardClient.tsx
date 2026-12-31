"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileUp,
  Lock,
  MessageCircle,
  Save,
  ShieldCheck,
} from "lucide-react";
import { NANDED_LOCALITIES } from "@/lib/constants";
import { VerificationBadge } from "./VerificationBadge";
import { SlidingTaskbar } from "./SlidingNav";

interface Props {
  expertName: string;
  profile: {
    id: string;
    headline: string;
    bio: string;
    qualifications: string;
    licences: string | null;
    yearsExperience: number;
    consultationModes: string[];
    availabilityStatus: string;
    availabilityNotes: string | null;
    verificationStatus: string;
    verificationScope: string | null;
    verificationNotes: string | null;
    whatsappConsent: boolean;
    portfolioSummary: string | null;
    phone: string | null;
    whatsappNumber: string | null;
    locality: string | null;
    categoryId: string;
    subcategoryId: string | null;
    skillNames: string[];
    serviceLocalities: string[];
    problemsSolvedCount: number;
    unlockedClientsCount: number;
    reviewCount: number;
    verificationDocuments: Array<{
      id: string;
      docType: string;
      title: string;
      fileName: string;
      status: string;
      signedUrl: string;
    }>;
  };
  categories: Array<{
    id: string;
    name: string;
    subcategories: Array<{ id: string; name: string }>;
  }>;
  enquiries: Array<{
    id: string;
    title: string;
    status: string;
    urgency: string;
    locality: string | null;
    categoryName: string;
    ownerName: string;
    isInvited: boolean;
    myProposalStatus: string | null;
  }>;
  consultations: Array<{
    id: string;
    userName: string;
    businessName: string | null;
    scheduledFor: string;
    mode: string;
    agenda: string | null;
    status: string;
    clientWhatsappUrl: string | null;
  }>;
}

export default function ExpertDashboardClient({
  expertName,
  profile,
  categories,
  enquiries,
  consultations,
  initialTab = "ENQUIRIES",
}: Props & { initialTab?: "ENQUIRIES" | "CONSULTATIONS" | "PROFILE" | "VERIFICATION" }) {
  const router = useRouter();
  const [tab, setTab] = useState<"ENQUIRIES" | "CONSULTATIONS" | "PROFILE" | "VERIFICATION">(
    initialTab
  );
  const [notice, setNotice] = useState<string | null>(null);

  const [availabilityStatus, setAvailabilityStatus] = useState(profile.availabilityStatus);
  const [availabilityNotes, setAvailabilityNotes] = useState(profile.availabilityNotes || "");

  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  const [qualifications, setQualifications] = useState(profile.qualifications);
  const [licences, setLicences] = useState(profile.licences || "");
  const [yearsExperience, setYearsExperience] = useState(String(profile.yearsExperience));
  const [modes, setModes] = useState<string[]>(profile.consultationModes);
  const [categoryId, setCategoryId] = useState(profile.categoryId || categories[0]?.id || "");
  const [subcategoryId, setSubcategoryId] = useState(profile.subcategoryId || "");
  const [skillsText, setSkillsText] = useState(profile.skillNames.join(", "));
  const [localitiesText, setLocalitiesText] = useState(
    profile.serviceLocalities.join(", ") || "Vazirabad"
  );
  const [portfolioSummary, setPortfolioSummary] = useState(profile.portfolioSummary || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [locality, setLocality] = useState(profile.locality || "Vazirabad");
  const [whatsappConsent, setWhatsappConsent] = useState(profile.whatsappConsent);

  const [docType, setDocType] = useState("CREDENTIAL");
  const [docTitle, setDocTitle] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);

  const selectedCat = categories.find((c) => c.id === categoryId);

  async function saveAvailability() {
    const res = await fetch("/api/experts/availability", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ availabilityStatus, availabilityNotes }),
    });
    if (res.ok) {
      setNotice(`Availability updated to ${availabilityStatus}.`);
      router.refresh();
    }
  }

  async function handleConsultationAction(
    id: string,
    status: "CONFIRMED" | "COMPLETED" | "CANCELLED"
  ) {
    const res = await fetch(`/api/consultations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice(`Session marked ${status.toLowerCase()}.`);
      router.refresh();
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/experts/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline,
        bio,
        qualifications,
        licences,
        yearsExperience: Number(yearsExperience),
        consultationModes: modes.length > 0 ? modes : ["ONLINE"],
        portfolioSummary,
        phone,
        whatsappNumber: phone,
        locality,
        whatsappConsent,
        categoryId,
        subcategoryId: subcategoryId || null,
        skillNames: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        serviceLocalities: localitiesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice("Expert profile saved! Clients can discover you in real time once verified.");
      router.refresh();
    } else {
      setNotice(data.error || "Unable to save profile.");
    }
  }

  async function handleUploadDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!docFile) return;
    const fd = new FormData();
    fd.set("docType", docType);
    fd.set("title", docTitle || "Credential Document");
    fd.set("file", docFile);
    const res = await fetch("/api/experts/verification-docs", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (res.ok) {
      setNotice("Document uploaded privately and queued for Admin verification.");
      setDocTitle("");
      setDocFile(null);
      router.refresh();
    } else {
      setNotice(data.error || "Upload failed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#e4ddd1] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0f6d52]">
            Expert Desk
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#13202e] sm:text-3xl">
            {expertName}
          </h1>
          <div className="mt-2">
            <VerificationBadge
              status={profile.verificationStatus}
              scope={profile.verificationScope}
            />
          </div>
          {profile.verificationNotes && (
            <p className="mt-1.5 text-xs text-[#4a5565]">
              Admin note: {profile.verificationNotes}
            </p>
          )}
        </div>

        {/* AVAILABILITY CONTROLS */}
        <div className="surface-card p-4 bg-[#faf8f4] space-y-2 lg:w-96">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#13202e]">Availability Status</span>
            <select
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value)}
              className="rounded-lg border border-[#d9d0c2] bg-white px-2.5 py-1 text-xs font-semibold"
            >
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="BUSY">BUSY</option>
              <option value="PAUSED">PAUSED</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={availabilityNotes}
              onChange={(e) => setAvailabilityNotes(e.target.value)}
              placeholder="Slot note (e.g. Evenings & Sat)"
              className="flex-1 rounded-lg border border-[#d9d0c2] bg-white px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={saveAvailability}
              className="rounded-lg bg-[#13202e] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Update
            </button>
          </div>
        </div>
      </div>

      {/* 100% REAL DB STATS */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Matched Enquiries</div>
          <div className="mt-1 text-2xl font-bold text-[#13202e]">{enquiries.length}</div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Clients Unlocked</div>
          <div className="mt-1 text-2xl font-bold text-[#c85a17]">
            {profile.unlockedClientsCount}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Problems Solved</div>
          <div className="mt-1 text-2xl font-bold text-[#0f6d52]">
            {profile.problemsSolvedCount}
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-[#5e6a78]">Real Client Reviews</div>
          <div className="mt-1 text-2xl font-bold text-[#13202e]">
            {profile.reviewCount}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#e4ddd1] bg-[#f2ebe0]/60 px-4 py-3 text-xs text-[#4a5565] flex items-center gap-2">
        <Lock className="h-4 w-4 text-[#0f6d52] shrink-0" />
        <span>
          Your phone &amp; email stay hidden on public pages. Only users who pay the platform connection fee set by Admin can unlock your direct contact details.
        </span>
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
          variant="emerald"
          activeKey={tab}
          onSelect={(key) => setTab(key as typeof tab)}
          items={[
            { key: "ENQUIRIES", label: `Enquiries (${enquiries.length})` },
            { key: "CONSULTATIONS", label: `Sessions (${consultations.length})` },
            { key: "PROFILE", label: "Profile & Skills" },
            { key: "VERIFICATION", label: `Verification Vault (${profile.verificationDocuments.length})` },
          ]}
        />
      </div>

      {tab === "ENQUIRIES" && (
        <div className="space-y-3">
          {enquiries.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-[#5e6a78]">
              No matching enquiries yet. Complete your Profile &amp; Skills and upload your Verification documents so clients in your field find you!
            </div>
          ) : (
            enquiries.map((eq) => (
              <div
                key={eq.id}
                className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {eq.isInvited && (
                      <span className="rounded-full bg-[#c85a17] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        Invited Directly
                      </span>
                    )}
                    <span className="rounded-full bg-[#f2ebe0] px-2.5 py-0.5 text-[11px] font-medium text-[#13202e]">
                      {eq.categoryName}
                    </span>
                    <span className="text-[11px] font-semibold text-rose-700">
                      {eq.urgency}
                    </span>
                    {eq.myProposalStatus && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#0f6d52]">
                        Response: {eq.myProposalStatus}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#13202e]">{eq.title}</h3>
                  <p className="text-xs text-[#5e6a78]">
                    By {eq.ownerName} • {eq.locality || "Nanded"} • {eq.status}
                  </p>
                </div>

                <Link
                  href={`/problems/${eq.id}`}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#13202e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0f6d52]"
                >
                  <span>{eq.myProposalStatus ? "Open Thread" : "Review & Respond"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "CONSULTATIONS" && (
        <div className="space-y-4">
          {consultations.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-[#5e6a78]">
              No scheduled sessions yet.
            </div>
          ) : (
            consultations.map((c) => (
              <div key={c.id} className="surface-card p-5 space-y-3">
                <div>
                  <span className="rounded-full bg-[#f2ebe0] px-2.5 py-0.5 text-[11px] font-semibold text-[#13202e]">
                    {c.status} • {c.mode}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-[#13202e]">
                    {c.userName}
                    {c.businessName ? ` (${c.businessName})` : ""}
                  </h3>
                  <p className="text-xs text-[#5e6a78] flex items-center gap-1 mt-0.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(c.scheduledFor).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  {c.agenda && <p className="mt-1 text-xs text-[#4a5565]">{c.agenda}</p>}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#e4ddd1] pt-3">
                  {c.status === "REQUESTED" && (
                    <button
                      type="button"
                      onClick={() => handleConsultationAction(c.id, "CONFIRMED")}
                      className="rounded-lg bg-[#0f6d52] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Confirm Session
                    </button>
                  )}
                  {c.status === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => handleConsultationAction(c.id, "COMPLETED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#13202e] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Mark Problem Solved</span>
                    </button>
                  )}
                  {c.clientWhatsappUrl && (
                    <a
                      href={c.clientWhatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp Client</span>
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "PROFILE" && (
        <form onSubmit={handleSaveProfile} className="surface-card p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Professional Headline *
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Primary Nanded Area
              </label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              >
                {NANDED_LOCALITIES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Professional Bio *
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] p-3 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Qualifications / Degrees *
              </label>
              <input
                type="text"
                required
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Licences / Bar / ICAI / COA Reg. (Optional)
              </label>
              <input
                type="text"
                value={licences}
                onChange={(e) => setLicences(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  const cat = categories.find((c) => c.id === e.target.value);
                  setSubcategoryId(cat?.subcategories[0]?.id || "");
                }}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Subcategory
              </label>
              <select
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              >
                <option value="">General</option>
                {selectedCat?.subcategories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Phone / WhatsApp *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Skills (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Nanded Service Areas (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={localitiesText}
                onChange={(e) => setLocalitiesText(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Work Experience Summary
            </label>
            <textarea
              rows={2}
              value={portfolioSummary}
              onChange={(e) => setPortfolioSummary(e.target.value)}
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] p-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={modes.includes("IN_PERSON")}
                onChange={(e) =>
                  setModes((prev) =>
                    e.target.checked
                      ? [...new Set([...prev, "IN_PERSON"])]
                      : prev.filter((m) => m !== "IN_PERSON")
                  )
                }
              />
              <span>In-person in Nanded</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={modes.includes("ONLINE")}
                onChange={(e) =>
                  setModes((prev) =>
                    e.target.checked
                      ? [...new Set([...prev, "ONLINE"])]
                      : prev.filter((m) => m !== "ONLINE")
                  )
                }
              />
              <span>Online consultations</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={whatsappConsent}
                onChange={(e) => setWhatsappConsent(e.target.checked)}
              />
              <span>Allow WhatsApp handoff after client unlocks contact</span>
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f6d52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0b543f]"
          >
            <Save className="h-4 w-4" />
            <span>Save Profile &amp; Skills</span>
          </button>
        </form>
      )}

      {tab === "VERIFICATION" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleUploadDoc} className="surface-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#13202e] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0f6d52]" />
              <span>Upload Verification Document</span>
            </h2>
            <p className="text-xs text-[#4a5565]">
              Upload your government ID and degree/license certificate to unlock your Verified Badge.
            </p>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Document Type
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-sm"
              >
                <option value="IDENTITY">Government Identity Proof</option>
                <option value="CREDENTIAL">Degree / Qualification Certificate</option>
                <option value="LICENSE">Professional License (ICAI / Bar / COA / MMC)</option>
                <option value="PORTFOLIO">Work / Portfolio Proof</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4a5565] mb-1">
                Document Label *
              </label>
              <input
                type="text"
                required
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="e.g. ICAI Membership Certificate"
                className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d9d0c2] bg-[#faf8f4] p-4 text-xs text-[#4a5565]">
                <FileUp className="h-4 w-4 text-[#0f6d52]" />
                <span>{docFile ? docFile.name : "Select PDF, PNG, JPG, or TXT (max 5 MB)"}</span>
                <input
                  type="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                  className="hidden"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#13202e] px-5 py-2.5 text-sm font-bold text-white"
            >
              Upload for Verification
            </button>
          </form>

          <div className="surface-card p-6 space-y-3">
            <h2 className="text-base font-bold text-[#13202e]">
              Submitted Credentials ({profile.verificationDocuments.length})
            </h2>
            {profile.verificationDocuments.length === 0 ? (
              <p className="text-xs text-[#5e6a78]">
                No documents uploaded yet.
              </p>
            ) : (
              profile.verificationDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#13202e]">{doc.title}</div>
                    <div className="text-[#5e6a78]">
                      {doc.docType} • {doc.fileName} • {doc.status}
                    </div>
                  </div>
                  <a
                    href={doc.signedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[#d9d0c2] bg-white px-2.5 py-1 font-semibold text-[#13202e]"
                  >
                    View
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
