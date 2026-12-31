"use client";

import React from "react";
import { CheckCircle2, FileSearch, Lock, UserCheck } from "lucide-react";

/**
 * Credential Verification Steps (Used on Expert Onboarding page)
 */
export function VerificationPipelineDiagram() {
  const stages = [
    {
      num: "01",
      title: "Build Practice Profile",
      desc: "List your qualifications, hands-on fields, and Nanded areas you serve.",
      icon: UserCheck,
    },
    {
      num: "02",
      title: "Upload Proof Privately",
      desc: "Identity and degree documents stay inside an encrypted private vault.",
      icon: Lock,
    },
    {
      num: "03",
      title: "Manual Review",
      desc: "Launcher Admin verifies uploaded documents before approval.",
      icon: FileSearch,
    },
    {
      num: "04",
      title: "Verified Specialist Seal",
      desc: "Your public card clearly displays which credentials were checked.",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="surface-card p-6 sm:p-8 bg-white">
      <h3 className="font-display text-2xl font-bold text-[#13202e]">
        How specialist verification works
      </h3>
      <p className="mt-1 text-sm text-[#4a5565]">
        Every profile badge states which original degree or registration was checked.
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stages.map((st) => (
          <div
            key={st.num}
            className="border-t-2 border-[#13202e]/15 pt-4 space-y-2"
          >
            <div className="flex items-center justify-between text-xs font-bold text-[#0f6d52]">
              <span>{st.num}</span>
              <st.icon className="h-4 w-4" />
            </div>
            <div className="text-sm font-bold text-[#13202e]">{st.title}</div>
            <p className="text-xs leading-relaxed text-[#4a5565]">{st.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
