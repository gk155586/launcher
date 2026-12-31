"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  FileUp,
  Loader2,
  Lock,
  Sparkles,
  Users,
} from "lucide-react";
import {
  CONSULTATION_MODES,
  LEGAL_DISCLOSURES,
  NANDED_LOCALITIES,
  URGENCY_LEVELS,
} from "@/lib/constants";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  subcategories: Array<{ id: string; name: string; slug: string }>;
  skills: Array<{ id: string; name: string }>;
}

export default function SubmitProblemForm({
  categories,
  isSignedIn,
  initialCategorySlug = "",
}: {
  categories: CategoryOption[];
  isSignedIn: boolean;
  initialCategorySlug?: string;
}) {
  const router = useRouter();
  const initialCat =
    categories.find((c) => c.slug === initialCategorySlug) || categories[0];

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [clarifiedSummary, setClarifiedSummary] = useState("");
  const [categoryId, setCategoryId] = useState(initialCat?.id || "");
  const [subcategoryId, setSubcategoryId] = useState(
    initialCat?.subcategories[0]?.id || ""
  );
  const [skillsInput, setSkillsInput] = useState("");
  const [locality, setLocality] = useState<string>("Vazirabad");
  const [modePreference, setModePreference] = useState<"ONLINE" | "IN_PERSON" | "HYBRID">("HYBRID");
  const [timeline, setTimeline] = useState("Within 1–2 weeks");
  const [urgency, setUrgency] = useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">("MEDIUM");
  const [confidentiality, setConfidentiality] = useState<"PUBLIC" | "PRIVATE">("PRIVATE");
  const [needsCoordinatorHelp, setNeedsCoordinatorHelp] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const [analyzing, setAnalyzing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = sessionStorage.getItem("nanded_problem_draft");
    if (!raw) return;
    try {
      const draft = JSON.parse(raw);
      if (draft.description) setDescription(draft.description);
      if (draft.suggestion) {
        if (draft.suggestion.suggestedTitle) setTitle(draft.suggestion.suggestedTitle);
        if (draft.suggestion.categoryId) setCategoryId(draft.suggestion.categoryId);
        if (draft.suggestion.subcategoryId) setSubcategoryId(draft.suggestion.subcategoryId);
        if (Array.isArray(draft.suggestion.extractedSkills)) {
          setSkillsInput(draft.suggestion.extractedSkills.join(", "));
        }
        if (draft.suggestion.suggestedUrgency) setUrgency(draft.suggestion.suggestedUrgency);
        if (draft.suggestion.suggestedMode) setModePreference(draft.suggestion.suggestedMode);
        if (draft.suggestion.clarifiedSummary) setClarifiedSummary(draft.suggestion.clarifiedSummary);
      }
      sessionStorage.removeItem("nanded_problem_draft");
    } catch {
      // ignore
    }
  }, []);

  async function handleAutoClassify() {
    const source = `${title} ${description}`.trim();
    if (source.length < 10) {
      setError("Describe your problem first so we can classify it.");
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: source, locality, modePreference }),
      });
      const data = await res.json();
      if (res.ok && data.suggestion) {
        const s = data.suggestion;
        if (!title.trim()) setTitle(s.suggestedTitle);
        setCategoryId(s.categoryId);
        setSubcategoryId(s.subcategoryId || "");
        setSkillsInput(s.extractedSkills.join(", "));
        setUrgency(s.suggestedUrgency);
        setModePreference(s.suggestedMode);
        setClarifiedSummary(s.clarifiedSummary);
      }
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "nanded_problem_draft",
          JSON.stringify({
            description,
            suggestion: {
              suggestedTitle: title,
              categoryId,
              subcategoryId,
              extractedSkills: skillsInput
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              suggestedUrgency: urgency,
              suggestedMode: modePreference,
              clarifiedSummary,
            },
          })
        );
      }
      router.push("/auth/login?next=/submit-problem");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const requiredSkills = skillsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const fd = new FormData();
      fd.set("title", title);
      fd.set("description", description);
      if (clarifiedSummary) fd.set("clarifiedSummary", clarifiedSummary);
      fd.set("categoryId", categoryId);
      if (subcategoryId) fd.set("subcategoryId", subcategoryId);
      fd.set("requiredSkills", JSON.stringify(requiredSkills));
      fd.set("locationCity", "Nanded");
      fd.set("locality", locality);
      fd.set("modePreference", modePreference);
      if (timeline) fd.set("timeline", timeline);
      fd.set("urgency", urgency);
      fd.set("confidentiality", confidentiality);
      fd.set("needsCoordinatorHelp", String(needsCoordinatorHelp));
      for (const file of files) {
        fd.append("files", file);
      }

      const res = await fetch("/api/problems", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit problem.");
      } else {
        router.push(`/problems/${data.problem.id}`);
        router.refresh();
      }
    } catch {
      setError("Network error submitting problem.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!isSignedIn && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <strong>Sign in to submit &amp; save matches:</strong> You can fill out your problem below—when ready to post, your draft carries cleanly through sign-in.
          </div>
          <Link
            href="/auth/login?next=/submit-problem"
            className="btn-kinetic shrink-0 rounded-xl bg-[#13202e] px-4 py-2 text-xs font-bold text-white"
          >
            Sign In
          </Link>
        </div>
      )}

      {/* STEP 1: PROBLEM DESCRIPTION */}
      <div className="surface-card p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold text-[#13202e]">
            1. Explain Your Problem
          </h2>
          <button
            type="button"
            onClick={handleAutoClassify}
            disabled={analyzing}
            className="btn-kinetic inline-flex items-center gap-1.5 rounded-xl bg-[#f2ebe0] px-3.5 py-2 text-xs font-bold text-[#9c420e] hover:bg-[#e8dcc9]"
          >
            {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>Auto-Fill Category</span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4a5565] mb-1">
            Describe what is happening &amp; what outcome you want *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write in plain words... e.g. We need a GST billing & stock portal connected to Tally for our wholesale store in Vazirabad."
            className="w-full rounded-2xl border border-[#d9d0c2] bg-[#faf8f4] p-4 text-sm focus:border-[#c85a17] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4a5565] mb-1">
            Short Problem Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Wholesale Kirana GST billing & inventory software"
            className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-4 py-3 text-sm focus:border-[#c85a17] focus:bg-white focus:outline-none"
          />
        </div>

        {clarifiedSummary && (
          <div className="rounded-xl border border-[#e4ddd1] bg-[#f2ebe0]/60 p-3 text-xs text-[#13202e] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0f6d52] shrink-0" />
            <span>{clarifiedSummary}</span>
          </div>
        )}
      </div>

      {/* STEP 2: CATEGORY & AREA */}
      <div className="surface-card p-6 sm:p-8 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#13202e]">
          2. Field, Nanded Area &amp; Urgency
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Category *
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                const nextId = e.target.value;
                setCategoryId(nextId);
                const cat = categories.find((c) => c.id === nextId);
                setSubcategoryId(cat?.subcategories[0]?.id || "");
              }}
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-3 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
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
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-3 text-sm"
            >
              <option value="">General {selectedCategory?.name}</option>
              {selectedCategory?.subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4a5565] mb-1">
            Skills Needed (Optional, comma-separated)
          </label>
          <input
            type="text"
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            placeholder="e.g. FSSAI Licensing, Billing & POS Systems"
            className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
          />
          {selectedCategory && selectedCategory.skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedCategory.skills.map((sk) => (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => {
                    const current = skillsInput
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (!current.includes(sk.name)) {
                      setSkillsInput([...current, sk.name].join(", "));
                    }
                  }}
                  className="rounded-md border border-[#e4ddd1] bg-white px-2 py-0.5 text-[11px] font-medium text-[#4a5565] hover:border-[#c85a17]"
                >
                  + {sk.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Nanded Area
            </label>
            <select
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
            >
              {NANDED_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Preferred Mode
            </label>
            <select
              value={modePreference}
              onChange={(e) =>
                setModePreference(e.target.value as "ONLINE" | "IN_PERSON" | "HYBRID")
              }
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
            >
              {CONSULTATION_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4a5565] mb-1">
              Urgency
            </label>
            <select
              value={urgency}
              onChange={(e) =>
                setUrgency(e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT")
              }
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-sm"
            >
              {URGENCY_LEVELS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* STEP 3: FILES & PRIVACY */}
      <div className="surface-card p-6 sm:p-8 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#13202e]">
          3. Timeline, Files &amp; Privacy
        </h2>

        <div>
          <label className="block text-xs font-bold text-[#4a5565] mb-1">
            Target Timeline
          </label>
          <input
            type="text"
            value={timeline}
            onChange={(e) => setTimeline(e.target.value)}
            placeholder="e.g. Within 7 days"
            className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4a5565] mb-1">
            Photos, Screenshots, or PDFs (Private Vault, max 5 MB each)
          </label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#d9d0c2] bg-[#faf8f4] p-4 text-xs font-medium text-[#4a5565] hover:border-[#c85a17]">
            <FileUp className="h-4 w-4 text-[#c85a17]" />
            <span>
              {files.length > 0
                ? `${files.length} file(s) attached: ${files.map((f) => f.name).join(", ")}`
                : "Click to upload PNG, JPG, PDF, TXT, or CSV"}
            </span>
            <input
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.csv"
              className="hidden"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs cursor-pointer ${
              confidentiality === "PRIVATE"
                ? "border-[#13202e] bg-[#f2ebe0]/60"
                : "border-[#e4ddd1]"
            }`}
          >
            <input
              type="radio"
              name="confidentiality"
              checked={confidentiality === "PRIVATE"}
              onChange={() => setConfidentiality("PRIVATE")}
              className="mt-0.5 accent-[#13202e]"
            />
            <div>
              <div className="font-bold text-[#13202e] flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-[#0f6d52]" />
                <span>Private Request</span>
              </div>
              <p className="mt-0.5 text-[#5e6a78]">
                Visible only to you and the specific experts you invite.
              </p>
            </div>
          </label>

          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs cursor-pointer ${
              confidentiality === "PUBLIC"
                ? "border-[#13202e] bg-[#f2ebe0]/60"
                : "border-[#e4ddd1]"
            }`}
          >
            <input
              type="radio"
              name="confidentiality"
              checked={confidentiality === "PUBLIC"}
              onChange={() => setConfidentiality("PUBLIC")}
              className="mt-0.5 accent-[#13202e]"
            />
            <div>
              <div className="font-bold text-[#13202e]">
                Open to Category Experts
              </div>
              <p className="mt-0.5 text-[#5e6a78]">
                Verified specialists in this category can review and reply.
              </p>
            </div>
          </label>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-3.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={needsCoordinatorHelp}
            onChange={(e) => setNeedsCoordinatorHelp(e.target.checked)}
            className="mt-0.5 accent-[#c85a17]"
          />
          <div>
            <div className="font-bold text-[#13202e] flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#c85a17]" />
              <span>Request priority shortlisting assistance from Launcher Support</span>
            </div>
          </div>
        </label>

        <p className="text-[11px] text-[#5e6a78]">
          {LEGAL_DISCLOSURES.confidentialityNotice}
        </p>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-kinetic w-full rounded-2xl bg-[#c85a17] py-4 text-base font-bold text-white shadow-md hover:bg-[#a94910] disabled:opacity-60"
        >
          {submitting
            ? "Submitting & Matching Real Experts..."
            : isSignedIn
              ? "Submit Problem & See Matching Experts"
              : "Save Draft & Sign In to Submit"}
        </button>
      </div>
    </form>
  );
}
