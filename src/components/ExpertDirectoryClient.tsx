"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Search,
  ShieldCheck,
  Square,
  Star,
  Unlock,
  X,
} from "lucide-react";
import type { PublicExpertSummary } from "@/lib/experts-query";
import { CATEGORY_IMAGES, formatINR, NANDED_LOCALITIES } from "@/lib/constants";
import { SlidingTaskbar } from "./SlidingNav";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface UnlockedContactInfo {
  phone: string | null;
  email: string;
  whatsappUrl: string | null;
  invoiceNumber: string;
}

type SortOption = "BEST" | "EXPERIENCE" | "SOLVED" | "RATING";

function localityMatches(candidate: string | null | undefined, filterLocality: string): boolean {
  if (!candidate) return false;
  const cand = candidate.toLowerCase();
  const target = filterLocality.toLowerCase();
  if (cand.includes(target) || target.includes(cand)) return true;

  const tokens = target
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !["area", "nanded", "city", "road"].includes(w));
  return tokens.some((tok) => cand.includes(tok));
}

export default function ExpertDirectoryClient({
  initialExperts,
  categories,
  platformConnectionFee,
  isSignedIn = false,
  unlockedExpertIds = [],
  unlockedContacts = {},
  initialCategory = "",
  initialLocality = "",
}: {
  initialExperts: PublicExpertSummary[];
  categories: CategoryOption[];
  platformConnectionFee: number;
  isSignedIn?: boolean;
  unlockedExpertIds?: string[];
  unlockedContacts?: Record<string, UnlockedContactInfo>;
  initialCategory?: string;
  initialLocality?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState(initialCategory);
  const [locality, setLocality] = useState(initialLocality);
  const [mode, setMode] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("BEST");

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const [unlockMap, setUnlockMap] = useState<Record<string, UnlockedContactInfo>>(unlockedContacts);
  const [unlockedExtras, setUnlockedExtras] = useState<string[]>(unlockedExpertIds);
  const [confirmExpert, setConfirmExpert] = useState<PublicExpertSummary | null>(null);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [justUnlockedBanner, setJustUnlockedBanner] = useState<string | null>(null);

  const unlockedSet = useMemo(
    () => new Set([...unlockedExtras, ...Object.keys(unlockMap)]),
    [unlockedExtras, unlockMap]
  );

  const categoryItems = useMemo(
    () => [
      { key: "ALL", label: "All Fields" },
      ...categories.map((c) => ({ key: c.slug, label: c.name })),
    ],
    [categories]
  );

  const filtered = useMemo(() => {
    const list = initialExperts.filter((e) => {
      if (
        categorySlug &&
        !e.categories.some((c) => c.categorySlug === categorySlug)
      ) {
        return false;
      }
      if (locality) {
        const match =
          localityMatches(e.locality, locality) ||
          e.serviceAreas.some((a) => localityMatches(a.locality, locality));
        if (!match) return false;
      }
      if (mode && !e.consultationModes.includes(mode)) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const blob = [
          e.name,
          e.headline,
          e.qualifications,
          e.locality || "",
          ...e.categories.map((c) => c.categoryName),
          ...e.skills.map((s) => s.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "EXPERIENCE") return b.yearsExperience - a.yearsExperience;
      if (sortBy === "SOLVED") return b.problemsSolvedCount - a.problemsSolvedCount;
      if (sortBy === "RATING") {
        if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
        return b.reviewCount - a.reviewCount;
      }
      const vDiff =
        (b.verificationStatus === "VERIFIED" ? 1 : 0) -
        (a.verificationStatus === "VERIFIED" ? 1 : 0);
      if (vDiff !== 0) return vDiff;
      return b.problemsSolvedCount + b.yearsExperience - (a.problemsSolvedCount + a.yearsExperience);
    });
    return sorted;
  }, [initialExperts, query, categorySlug, locality, mode, sortBy]);

  const compareExperts = useMemo(
    () => initialExperts.filter((e) => compareIds.includes(e.id)),
    [initialExperts, compareIds]
  );

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? [...prev.slice(1), id]
          : [...prev, id]
    );
  }

  function resetAllFilters() {
    setQuery("");
    setCategorySlug("");
    setLocality("");
    setMode("");
    setSortBy("BEST");
  }

  async function executeUnlockContact(expert: PublicExpertSummary) {
    if (!isSignedIn) {
      router.push("/auth/login?next=/experts");
      return;
    }
    setUnlockingId(expert.id);
    setUnlockError(null);
    try {
      const res = await fetch("/api/unlocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expertId: expert.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUnlockError(data.error || "Unable to complete platform fee payment.");
        return;
      }
      setUnlockedExtras((prev) => (prev.includes(expert.id) ? prev : [...prev, expert.id]));
      setUnlockMap((prev) => ({
        ...prev,
        [expert.id]: {
          phone: data.contact?.phone || null,
          email: data.contact?.email || "",
          whatsappUrl: data.contact?.whatsappUrl || null,
          invoiceNumber: data.unlock?.invoiceNumber || "PAID",
        },
      }));
      setJustUnlockedBanner(`${expert.name}'s phone, WhatsApp & Gmail are now unlocked!`);
      setConfirmExpert(null);
      router.refresh();
    } catch {
      setUnlockError("Network error while unlocking contact.");
    } finally {
      setUnlockingId(null);
    }
  }

  const hasActiveFilters = Boolean(query || categorySlug || locality || mode || sortBy !== "BEST");

  return (
    <div className="space-y-6 pb-16">
      {/* CLEAN FILTER CONTROLS (CATEGORY TASKBAR + 1 COMPACT BAR) */}
      <div className="space-y-4">
        <SlidingTaskbar
          variant="clay"
          className="w-full"
          activeKey={categorySlug || "ALL"}
          onSelect={(key) => setCategorySlug(key === "ALL" ? "" : key)}
          items={categoryItems}
        />

        <div className="surface-card p-3.5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#7c8591]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, skill, GST, FSSAI, IoT..."
              className="w-full rounded-xl border border-[#d9d0c2] bg-[#faf8f4] py-2.5 pl-10 pr-3 text-sm focus:border-[#c85a17] focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SlidingTaskbar
              variant="warm"
              activeKey={mode || "ANY"}
              onSelect={(key) => setMode(key === "ANY" ? "" : key)}
              items={[
                { key: "ANY", label: "All" },
                { key: "IN_PERSON", label: "In-Person" },
                { key: "ONLINE", label: "Online" },
              ]}
            />

            <select
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              aria-label="Filter by Nanded area"
              className="rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-xs font-semibold text-[#13202e] focus:border-[#c85a17] focus:bg-white focus:outline-none"
            >
              <option value="">All Areas</option>
              {NANDED_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort experts"
              className="rounded-xl border border-[#d9d0c2] bg-[#faf8f4] px-3 py-2.5 text-xs font-semibold text-[#13202e] focus:border-[#c85a17] focus:bg-white focus:outline-none"
            >
              <option value="BEST">Best Match</option>
              <option value="EXPERIENCE">Most Experience</option>
              <option value="SOLVED">Most Solved</option>
              <option value="RATING">Top Rated</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-2 py-1 text-xs font-bold text-[#c85a17] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {justUnlockedBanner && (
        <div className="animate-menu-pop rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-[#0f6d52] flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{justUnlockedBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setJustUnlockedBanner(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {unlockError && (
        <div className="animate-menu-pop rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <span>{unlockError}</span>
          <button type="button" onClick={() => setUnlockError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* AIRY, UNCLUTTERED EXPERT GRID */}
      {filtered.length === 0 ? (
        <div className="surface-card p-10 text-center space-y-4 animate-menu-pop">
          <h3 className="font-heading text-xl font-bold text-[#13202e]">
            No experts match these filters
          </h3>
          <p className="mx-auto max-w-md text-sm text-[#4a5565]">
            Clear filters to browse all specialists or post your problem for local matching.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="btn-kinetic rounded-xl border border-[#13202e] bg-white px-5 py-2.5 text-sm font-bold text-[#13202e]"
              >
                Show All Experts
              </button>
            )}
            <Link
              href="/submit-problem"
              className="btn-kinetic rounded-xl bg-[#c85a17] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#a94910]"
            >
              Submit a Problem
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exp) => {
            const selected = compareIds.includes(exp.id);
            const isUnlocked = unlockedSet.has(exp.id);
            const contact = unlockMap[exp.id];
            const primaryCatSlug = exp.categories[0]?.categorySlug || "business-startup";
            const coverImg = CATEGORY_IMAGES[primaryCatSlug] || "/images/hero-collaboration.jpg";
            const initials = exp.name
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={exp.id}
                className="surface-card overflow-hidden flex flex-col justify-between group hover:border-[#c85a17]/75 hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300"
              >
                <div>
                  {/* Clean Visual Cover */}
                  <div className="relative h-32 overflow-hidden">
                    <img
                      src={coverImg}
                      alt={exp.categories[0]?.categoryName || exp.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#13202e]/80 via-[#13202e]/20 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#13202e]/85 backdrop-blur px-3 py-1 text-[11px] font-bold text-white">
                        {exp.categories[0]?.categoryName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {exp.reviewCount > 0 ? `${exp.avgRating} (${exp.reviewCount})` : "New"}
                      </span>
                    </div>
                  </div>

                  {/* Spacious Identity & Headline */}
                  <div className="p-5 pb-3 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#13202e] to-[#263d55] text-sm font-extrabold text-white">
                        {initials || "EX"}
                        {exp.availabilityStatus === "AVAILABLE" && (
                          <span
                            title="Available"
                            className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-heading text-lg font-bold text-[#13202e] flex items-center gap-1.5">
                          <span className="truncate">{exp.name}</span>
                          {exp.verificationStatus === "VERIFIED" && (
                            <BadgeCheck className="h-4 w-4 shrink-0 text-[#0f6d52]" />
                          )}
                        </h2>
                        <p className="text-xs font-medium text-[#5e6a78] flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0 text-[#c85a17]" />
                          <span>
                            {exp.locality || exp.city} • {exp.yearsExperience} yrs • {exp.problemsSolvedCount} solved
                          </span>
                        </p>
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-[#13202e] line-clamp-2 leading-snug">
                      {exp.headline}
                    </p>
                  </div>
                </div>

                {/* Clean Contact & Unlock Footer */}
                <div className="px-5 pb-5 pt-2 space-y-3">
                  {isUnlocked ? (
                    <div className="animate-menu-pop rounded-xl border border-emerald-200 bg-emerald-50/75 p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#0f6d52]">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Contact Unlocked</span>
                        </span>
                        {contact?.invoiceNumber && (
                          <span className="font-mono text-[10px]">{contact.invoiceNumber}</span>
                        )}
                      </div>
                      {contact?.phone && (
                        <a
                          href={`tel:${contact.phone}`}
                          className="flex items-center gap-1.5 font-bold text-[#13202e] hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#c85a17]" />
                          <span>{contact.phone}</span>
                        </a>
                      )}
                      {contact?.email && (
                        <a
                          href={`mailto:${contact.email}`}
                          className="flex items-center gap-1.5 text-[#4a5565] hover:underline truncate"
                        >
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#13202e]" />
                          <span className="truncate">{contact.email}</span>
                        </a>
                      )}
                      {contact?.whatsappUrl && (
                        <a
                          href={contact.whatsappUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-kinetic mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp Now</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#5e6a78]">
                        <span className="inline-flex items-center gap-1 text-[#13202e]">
                          <Lock className="h-3 w-3 text-[#c85a17]" />
                          <span>Contact Details Locked</span>
                        </span>
                        <span className="text-[#0f6d52] font-bold">₹0 Expert Fee</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmExpert(exp)}
                        className="btn-kinetic w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#c85a17] py-2.5 text-xs font-bold text-white hover:bg-[#a94910]"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        <span>Pay {formatINR(platformConnectionFee)} &amp; Unlock Contact</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-[#f2ebe0] text-xs">
                    <button
                      type="button"
                      onClick={() => toggleCompare(exp.id)}
                      className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                        selected ? "text-[#c85a17]" : "text-[#5e6a78] hover:text-[#13202e]"
                      }`}
                    >
                      {selected ? (
                        <CheckSquare className="h-3.5 w-3.5" />
                      ) : (
                        <Square className="h-3.5 w-3.5" />
                      )}
                      <span>Compare</span>
                    </button>

                    <Link
                      href={`/experts/${exp.id}`}
                      className="inline-flex items-center gap-1 font-bold text-[#13202e] hover:text-[#c85a17]"
                    >
                      <span>View Details</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STICKY FLOATING COMPARE TRAY */}
      {compareExperts.length > 0 && (
        <div className="animate-menu-pop fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-2xl border border-[#13202e]/20 bg-[#13202e] px-4 py-3 text-white shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Scale className="h-4 w-4 text-amber-300 shrink-0" />
            <span className="font-bold">{compareExperts.length}/3 selected:</span>
            {compareExperts.map((ce) => (
              <span
                key={ce.id}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 font-semibold"
              >
                <span className="max-w-[110px] truncate">{ce.name}</span>
                <button
                  type="button"
                  onClick={() => toggleCompare(ce.id)}
                  aria-label={`Remove ${ce.name}`}
                  className="text-white/70 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/75 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="btn-kinetic rounded-xl bg-[#c85a17] px-4 py-2 text-xs font-bold text-white hover:bg-[#a94910]"
            >
              Compare Side-by-Side
            </button>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE COMPARE MODAL */}
      {compareModalOpen && compareExperts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13202e]/60 p-4 backdrop-blur-xs">
          <div className="animate-menu-pop surface-card w-full max-w-4xl bg-white p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#e4ddd1] pb-3">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-[#c85a17]" />
                <h2 className="font-heading text-xl font-bold text-[#13202e]">
                  Side-by-Side Expert Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="rounded-xl border border-[#e4ddd1] p-2 hover:bg-[#f2ebe0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#d9d0c2] text-[#5e6a78]">
                    <th className="py-3 pr-4 font-bold uppercase tracking-wide">Criteria</th>
                    {compareExperts.map((ce) => (
                      <th key={ce.id} className="py-3 px-3 text-sm font-bold text-[#13202e]">
                        {ce.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4ddd1]">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#5e6a78]">Category</td>
                    {compareExperts.map((ce) => (
                      <td key={ce.id} className="py-3 px-3 font-semibold text-[#c85a17]">
                        {ce.categories[0]?.categoryName || "-"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#5e6a78]">Qualifications</td>
                    {compareExperts.map((ce) => (
                      <td key={ce.id} className="py-3 px-3 text-[#13202e]">
                        {ce.qualifications}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#5e6a78]">Experience</td>
                    {compareExperts.map((ce) => (
                      <td key={ce.id} className="py-3 px-3 font-bold text-[#13202e]">
                        {ce.yearsExperience} years
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#5e6a78]">Problems Solved</td>
                    {compareExperts.map((ce) => (
                      <td key={ce.id} className="py-3 px-3 font-bold text-[#0f6d52]">
                        {ce.problemsSolvedCount} solved
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#5e6a78]">Nanded Area</td>
                    {compareExperts.map((ce) => (
                      <td key={ce.id} className="py-3 px-3">
                        {ce.locality || ce.city}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#5e6a78]">Contact Access</td>
                    {compareExperts.map((ce) => {
                      const unlocked = unlockedSet.has(ce.id);
                      return (
                        <td key={ce.id} className="py-3 px-3">
                          {unlocked ? (
                            <span className="font-bold text-[#0f6d52]">Unlocked ✓</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setCompareModalOpen(false);
                                setConfirmExpert(ce);
                              }}
                              className="btn-kinetic rounded-lg bg-[#c85a17] px-3 py-1.5 font-bold text-white"
                            >
                              Pay {formatINR(platformConnectionFee)} &amp; Unlock
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* UNLOCK CONFIRMATION MODAL */}
      {confirmExpert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13202e]/60 p-4 backdrop-blur-xs">
          <div className="animate-menu-pop surface-card w-full max-w-md bg-white p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#c85a17]">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#13202e]">
                    Unlock {confirmExpert.name}
                  </h2>
                  <p className="text-xs text-[#5e6a78]">
                    {confirmExpert.categories[0]?.categoryName} • {confirmExpert.locality || confirmExpert.city}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmExpert(null)}
                className="rounded-lg p-1.5 text-[#5e6a78] hover:bg-[#f2ebe0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#faf8f4] border border-[#e4ddd1] p-4 space-y-2 text-xs">
              <div className="flex justify-between font-semibold text-[#4a5565]">
                <span>Expert Consultation Fee</span>
                <span className="font-bold text-[#0f6d52]">₹0 (Free)</span>
              </div>
              <div className="flex justify-between font-bold text-[#13202e] text-sm border-t border-[#e4ddd1] pt-2">
                <span>Single Platform Access Fee</span>
                <span className="text-[#c85a17]">{formatINR(platformConnectionFee)}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#4a5565]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0f6d52]" />
                <span>Credential status: {confirmExpert.verificationScope || confirmExpert.verificationStatus}</span>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 shrink-0 text-[#c85a17]" />
                <span>Immediately reveals verified mobile number, WhatsApp &amp; Gmail address.</span>
              </div>
            </div>

            {isSignedIn ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmExpert(null)}
                  className="rounded-xl border border-[#e4ddd1] px-4 py-3 text-xs font-bold text-[#4a5565] hover:bg-[#f2ebe0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={unlockingId === confirmExpert.id}
                  onClick={() => executeUnlockContact(confirmExpert)}
                  className="btn-kinetic flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#c85a17] py-3 text-sm font-bold text-white hover:bg-[#a94910] disabled:opacity-60"
                >
                  {unlockingId === confirmExpert.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Unlock className="h-4 w-4" />
                  )}
                  <span>Confirm Pay {formatINR(platformConnectionFee)} &amp; Reveal Contact</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-950">
                  Sign in once with your verified Gmail so your unlocked expert contacts &amp; receipts are saved permanently in your User Desk.
                </p>
                <div className="flex gap-2">
                  <Link
                    href="/auth/login?next=/experts"
                    className="btn-kinetic flex-1 rounded-xl bg-[#c85a17] py-3 text-center text-xs font-bold text-white hover:bg-[#a94910]"
                  >
                    Sign In to Unlock ({formatINR(platformConnectionFee)})
                  </Link>
                  <Link
                    href="/auth/register"
                    className="btn-kinetic rounded-xl border border-[#13202e] bg-white px-4 py-3 text-xs font-bold text-[#13202e] hover:bg-[#f2ebe0]"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
