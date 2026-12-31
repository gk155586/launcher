import { BadgeCheck, Clock, ShieldAlert, XCircle } from "lucide-react";

export function VerificationBadge({
  status,
  scope,
  compact = false,
}: {
  status: string;
  scope?: string | null;
  compact?: boolean;
}) {
  if (status === "VERIFIED") {
    return (
      <div className="inline-flex flex-col gap-1">
        <span
          title={scope || "Identity and relevant credentials verified"}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#0f6d52] border border-emerald-200"
        >
          <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Verified Credentials</span>
        </span>
        {!compact && scope && (
          <span className="text-[11px] text-[#4a5565] leading-snug">
            Scope: {scope}
          </span>
        )}
      </div>
    );
  }

  if (status === "UNDER_REVIEW") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>Under Verification Review</span>
      </span>
    );
  }

  if (status === "REJECTED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 border border-rose-200">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        <span>Verification Declined</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
      <span>Pending Verification</span>
    </span>
  );
}
