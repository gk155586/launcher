"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  Search,
  Star,
} from "lucide-react";
import { formatINR } from "@/lib/constants";

interface PreviewMatch {
  expertId: string;
  name: string;
  headline: string;
  locality: string | null;
  verificationStatus: string;
  availabilityStatus: string;
  avgRating: number;
  reviewCount: number;
  problemsSolvedCount: number;
  score: number;
  reasons: string[];
}

interface AssistantResult {
  suggestion: {
    categoryId: string;
    categoryName: string;
    categorySlug: string;
    subcategoryName: string | null;
    secondaryCategories: string[];
    extractedSkills: string[];
    suggestedUrgency: string;
    suggestedMode: string;
    suggestedTitle: string;
    clarifiedSummary: string;
  };
  previewMatches: PreviewMatch[];
  platformConnectionFee: number;
}

const EXAMPLE_PROMPTS = [
  {
    label: "Restaurant & FSSAI",
    text: "Opening a restaurant near Vazirabad: need kitchen layout, FSSAI license, and GST setup.",
  },
  {
    label: "Tally & GST Billing",
    text: "Our wholesale shop needs billing & inventory software linked to Tally.",
  },
  {
    label: "Solar Farm Drip",
    text: "Need solar soil-moisture drip irrigation prototype near Vishnupuri.",
  },
  {
    label: "MIDC Machine Fault",
    text: "Packaging machine in MIDC Nanded is leaking packets; need repair engineer.",
  },
];

export default function ProblemAssistantWidget() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssistantResult | null>(null);

  async function handleAnalyze(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (text.trim().length < 5) {
      setError("Describe your problem in at least a few words.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to analyze right now.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error while matching.");
    } finally {
      setLoading(false);
    }
  }

  function handleContinueToSubmit() {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "nanded_problem_draft",
        JSON.stringify({
          description: text,
          suggestion: result?.suggestion ?? null,
        })
      );
    }
    router.push("/submit-problem");
  }

  return (
    <div className="surface-card p-6 sm:p-8 shadow-sm space-y-4 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#f2ebe0] pb-3">
        <h3 className="font-heading text-lg font-bold text-[#13202e]">
          What are you trying to solve?
        </h3>
        <span className="text-xs text-[#5e6a78]">
          Write in plain words—no technical terms required
        </span>
      </div>

      <form onSubmit={handleAnalyze} className="space-y-3.5">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Example: Setting up a small clinic near Shivaji Nagar and need patient queue workflow plus statutory compliance advice..."
          className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] p-4 text-sm text-[#13202e] placeholder:text-[#7c8591] focus:border-[#c85a17] focus:bg-white focus:outline-none transition-colors"
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-[#5e6a78] mr-1">Common requests:</span>
          {EXAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => setText(sample.text)}
              className="rounded-lg border border-[#e4ddd1] bg-[#faf8f4] px-3 py-1 text-xs font-medium text-[#13202e] hover:border-[#c85a17] hover:bg-white"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="btn-kinetic inline-flex items-center justify-center gap-2 rounded-xl bg-[#c85a17] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#a94910] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking Specialists...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Check Matching Specialists</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleContinueToSubmit}
            className="btn-kinetic inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#13202e] bg-white px-4 py-2.5 text-sm font-bold text-[#13202e] hover:bg-[#f2ebe0]"
          >
            <span>Open Full Request Form</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      {result?.suggestion && (
        <div className="animate-menu-pop border-t border-[#e4ddd1] pt-4 space-y-3">
          <div className="rounded-xl bg-[#f2ebe0]/70 p-3 text-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#13202e]">
                Best Category: {result.suggestion.categoryName}
                {result.suggestion.subcategoryName
                  ? ` → ${result.suggestion.subcategoryName}`
                  : ""}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {result.suggestion.extractedSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#13202e] border border-[#e4ddd1]"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>

          {result.previewMatches.length === 0 ? (
            <div className="rounded-xl border border-[#e4ddd1] bg-[#faf8f4] p-4 text-xs text-[#4a5565]">
              No verified specialists have joined this category yet. Submit your full problem request so newly verified local experts can respond right away!
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5e6a78]">
                <span className="font-bold text-[#13202e]">
                  Matching Verified Experts in Nanded
                </span>
                <span>
                  Unlock contact for {formatINR(result.platformConnectionFee)} platform fee
                </span>
              </div>

              {result.previewMatches.map((m) => (
                <Link
                  key={m.expertId}
                  href={`/experts/${m.expertId}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#e4ddd1] bg-white p-3.5 hover:border-[#c85a17] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#13202e]">
                        {m.name}
                      </span>
                      <BadgeCheck className="h-4 w-4 text-[#0f6d52]" />
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {m.reviewCount > 0 ? `${m.avgRating} (${m.reviewCount})` : "New"}
                      </span>
                    </div>
                    <p className="text-xs text-[#4a5565]">{m.headline}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5e6a78]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {m.locality || "Nanded"}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0f6d52]">
                        <CheckCircle2 className="h-3 w-3" />
                        {m.problemsSolvedCount} solved
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-3 w-3 text-[#c85a17]" />
                        Contact locked ({formatINR(result.platformConnectionFee)})
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span className="inline-block rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-[#0f6d52] border border-emerald-200">
                      {m.score}% Match
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
