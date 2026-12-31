"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Lock, MapPin, Navigation } from "lucide-react";
import type { PublicExpertSummary } from "@/lib/experts-query";
import { formatINR } from "@/lib/constants";

interface HubNode {
  id: string;
  label: string;
  filterLocality: string;
  roleHint: string;
  x: number; // 0..600 SVG viewBox X
  y: number; // 0..380 SVG viewBox Y
}

const NANDED_HUBS: HubNode[] = [
  {
    id: "taroda",
    label: "Taroda Naka",
    filterLocality: "Taroda Naka",
    roleHint: "Finance, Tax & North Ring Road Trade",
    x: 245,
    y: 78,
  },
  {
    id: "cidco",
    label: "CIDCO",
    filterLocality: "CIDCO New Nanded",
    roleHint: "Growing Residential, Startups & Agri Retail",
    x: 415,
    y: 96,
  },
  {
    id: "ganesh",
    label: "Ganesh Nagar",
    filterLocality: "Ganesh Nagar",
    roleHint: "Commercial Spaces, Architecture & Clinics",
    x: 168,
    y: 138,
  },
  {
    id: "vazirabad",
    label: "Vazirabad",
    filterLocality: "Vazirabad",
    roleHint: "Main Commerce, Restaurants, Legal & Software",
    x: 288,
    y: 165,
  },
  {
    id: "shivaji",
    label: "Shivaji Nagar",
    filterLocality: "Shivaji Nagar",
    roleHint: "Clinics, Licensing, Offices & Coaching",
    x: 375,
    y: 178,
  },
  {
    id: "itwara",
    label: "Itwara",
    filterLocality: "Itwara",
    roleHint: "Wholesale Grain, Cloth & Hardware Markets",
    x: 214,
    y: 230,
  },
  {
    id: "midc",
    label: "MIDC Nanded",
    filterLocality: "MIDC Area Nanded",
    roleHint: "Dal Mills, Packaging Lines & Engineering",
    x: 472,
    y: 266,
  },
  {
    id: "vishnupuri",
    label: "Vishnupuri",
    filterLocality: "Vishnupuri",
    roleHint: "Agri-Tech, Drip Irrigation & Campus Belt",
    x: 145,
    y: 315,
  },
];

function areaMatches(candidate: string | null | undefined, filterLocality: string): boolean {
  if (!candidate) return false;
  const cand = candidate.toLowerCase();
  const target = filterLocality.toLowerCase();
  if (cand.includes(target) || target.includes(cand)) return true;

  const tokens = target
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !["area", "nanded", "city", "road"].includes(w));
  return tokens.some((tok) => cand.includes(tok));
}

export default function NandedHubMap({
  experts,
  platformConnectionFee,
}: {
  experts: PublicExpertSummary[];
  platformConnectionFee: number;
}) {
  const [activeId, setActiveId] = useState<string>("vazirabad");
  const activeHub = NANDED_HUBS.find((h) => h.id === activeId) || NANDED_HUBS[3];

  const hubExperts = useMemo(() => {
    const map = new Map<string, PublicExpertSummary[]>();
    for (const hub of NANDED_HUBS) {
      const matched = experts.filter(
        (exp) =>
          areaMatches(exp.locality, hub.filterLocality) ||
          exp.serviceAreas.some((a) => areaMatches(a.locality, hub.filterLocality))
      );
      map.set(hub.id, matched);
    }
    return map;
  }, [experts]);

  const currentList = hubExperts.get(activeHub.id) || [];

  return (
    <div className="surface-card overflow-hidden bg-white shadow-sm">
      <div className="grid lg:grid-cols-12">
        {/* LEFT: INTERACTIVE ARCHITECTURAL NANDED CITY RADAR */}
        <div className="lg:col-span-7 bg-[#faf8f4] border-b lg:border-b-0 lg:border-r border-[#e4ddd1] p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-xl font-bold text-[#13202e]">
                Specialists across Nanded neighbourhoods
              </h3>
              <p className="text-xs text-[#5e6a78]">
                Click any locality hub to see checked professionals serving that part of the city.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#e4ddd1] px-3 py-1 text-[11px] font-bold text-[#0f6d52]">
              <Navigation className="h-3 w-3 text-[#c85a17]" />
              <span>Live City Map</span>
            </span>
          </div>

          {/* Crisp SVG Topographic Map of Nanded + Godavari Curve */}
          <div className="relative rounded-2xl border border-[#e4ddd1] bg-[#f7f3eb] overflow-hidden">
            <svg viewBox="0 0 600 380" className="w-full h-auto block select-none">
              <defs>
                <pattern id="grid-nanded" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path
                    d="M 30 0 L 0 0 0 30"
                    fill="none"
                    stroke="#13202e"
                    strokeOpacity="0.045"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>

              <rect width="600" height="380" fill="url(#grid-nanded)" />

              {/* Major Arterial Roads */}
              <path
                d="M 90 120 Q 260 155 490 275"
                fill="none"
                stroke="#13202e"
                strokeOpacity="0.12"
                strokeWidth="2.5"
                strokeDasharray="6 6"
              />
              <path
                d="M 245 45 Q 275 155 210 265 T 135 350"
                fill="none"
                stroke="#13202e"
                strokeOpacity="0.12"
                strokeWidth="2.5"
              />
              <path
                d="M 415 70 Q 405 160 375 190 T 475 280"
                fill="none"
                stroke="#13202e"
                strokeOpacity="0.09"
                strokeWidth="2"
              />

              {/* Godavari River Flowing Through Nanded */}
              <path
                d="M -20 285 C 120 265, 210 315, 340 270 C 440 235, 520 250, 620 225"
                fill="none"
                stroke="#0f6d52"
                strokeOpacity="0.18"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M -20 285 C 120 265, 210 315, 340 270 C 440 235, 520 250, 620 225"
                fill="none"
                stroke="#0f6d52"
                strokeOpacity="0.35"
                strokeWidth="2"
                strokeDasharray="10 6"
              />
              <text
                x="490"
                y="222"
                fill="#0f6d52"
                fillOpacity="0.65"
                fontSize="10"
                fontWeight="700"
                letterSpacing="1.5"
              >
                GODAVARI RIVER
              </text>

              {/* Elastic Slow-Motion Gliding Radar Target Ring */}
              <g
                style={{
                  transform: `translate(${activeHub.x}px, ${activeHub.y}px)`,
                  transition: "transform 620ms cubic-bezier(0.22, 1.18, 0.36, 1)",
                }}
              >
                <circle r="34" fill="#c85a17" fillOpacity="0.10" />
                <circle
                  r="22"
                  fill="none"
                  stroke="#c85a17"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              </g>

              {/* Locality Nodes */}
              {NANDED_HUBS.map((hub) => {
                const isSelected = hub.id === activeHub.id;
                const count = (hubExperts.get(hub.id) || []).length;
                return (
                  <g
                    key={hub.id}
                    onClick={() => setActiveId(hub.id)}
                    onMouseEnter={() => setActiveId(hub.id)}
                    className="cursor-pointer group"
                  >
                    {/* Hit area */}
                    <circle cx={hub.x} cy={hub.y} r="22" fill="transparent" />
                    {/* Outer node ring */}
                    <circle
                      cx={hub.x}
                      cy={hub.y}
                      r={isSelected ? 10 : 7}
                      fill={isSelected ? "#c85a17" : "#ffffff"}
                      stroke={isSelected ? "#13202e" : "#13202e"}
                      strokeWidth={isSelected ? 2.5 : 1.8}
                      style={{ transition: "all 420ms cubic-bezier(0.22, 1.18, 0.36, 1)" }}
                    />
                    {/* Inner count badge dot */}
                    {isSelected && (
                      <circle cx={hub.x} cy={hub.y} r="3.2" fill="#ffffff" />
                    )}
                    {/* Label */}
                    <text
                      x={hub.x}
                      y={hub.y - 14}
                      textAnchor="middle"
                      fontSize={isSelected ? "12" : "10.5"}
                      fontWeight={isSelected ? "800" : "700"}
                      fill={isSelected ? "#13202e" : "#4a5565"}
                    >
                      {hub.label} ({count})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick Locality Switch Pills for Touch Devices */}
          <div className="flex flex-wrap gap-1.5">
            {NANDED_HUBS.map((hub) => {
              const active = hub.id === activeHub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setActiveId(hub.id)}
                  className={`rounded-full px-3 py-1 text-xs font-bold border transition-all duration-400 ${
                    active
                      ? "bg-[#13202e] text-white border-[#13202e]"
                      : "bg-white text-[#4a5565] border-[#e4ddd1] hover:border-[#c85a17] hover:text-[#13202e]"
                  }`}
                >
                  {hub.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: SELECTED AREA SPECIALISTS */}
        <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="border-b border-[#f2ebe0] pb-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#c85a17]">
                <MapPin className="h-3.5 w-3.5" />
                <span>Selected Area</span>
              </div>
              <h4 className="font-display text-2xl font-bold text-[#13202e] mt-0.5">
                {activeHub.label}
              </h4>
              <p className="text-xs text-[#5e6a78] mt-0.5">{activeHub.roleHint}</p>
            </div>

            {currentList.length === 0 ? (
              <div className="rounded-2xl border border-[#e4ddd1] bg-[#faf8f4] p-5 text-xs text-[#4a5565] space-y-2">
                <p>No listed specialist is anchored strictly to {activeHub.label} yet.</p>
                <Link
                  href="/submit-problem"
                  className="inline-block font-bold text-[#c85a17] hover:underline"
                >
                  Post your request for local matches →
                </Link>
              </div>
            ) : (
              <div key={activeHub.id} className="animate-menu-pop space-y-3">
                {currentList.slice(0, 3).map((exp) => {
                  const initials = exp.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <Link
                      key={exp.id}
                      href={`/experts/${exp.id}`}
                      className="block rounded-2xl border border-[#e4ddd1] bg-[#faf8f4]/70 p-4 hover:border-[#c85a17] hover:bg-white transition-all group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#13202e] text-xs font-extrabold text-white">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#13202e] flex items-center gap-1 truncate group-hover:text-[#c85a17]">
                              <span className="truncate">{exp.name}</span>
                              {exp.verificationStatus === "VERIFIED" && (
                                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0f6d52]" />
                              )}
                            </div>
                            <div className="text-[11px] font-semibold text-[#5e6a78] truncate">
                              {exp.categories[0]?.categoryName} • {exp.yearsExperience} yrs
                            </div>
                          </div>
                        </div>

                        <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white border border-[#e4ddd1] px-2 py-0.5 text-[10px] font-bold text-[#13202e]">
                          <Lock className="h-2.5 w-2.5 text-[#c85a17]" />
                          <span>{formatINR(platformConnectionFee)}</span>
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#4a5565] line-clamp-1">
                        {exp.headline}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            href={`/experts?locality=${encodeURIComponent(activeHub.filterLocality)}`}
            className="btn-kinetic w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#13202e] py-3 text-xs font-bold text-white hover:bg-[#c85a17]"
          >
            <span>Explore all {activeHub.label} specialists</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
