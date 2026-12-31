export const APP_NAME = "Launcher";
export const APP_TAGLINE = "Your Bridge to Real Local Experts";
export const APP_PROMISE =
  "Describe your problem once and unlock verified Nanded experts for one simple platform fee.";

export const CATEGORY_IMAGES: Record<string, string> = {
  "it-technology": "/images/story-software-shop.jpg",
  engineering: "/images/agri-iot-story.jpg",
  legal: "/images/verified-trust.jpg",
  "finance-accounting": "/images/step-1-describe.jpg",
  hospitality: "/images/restaurant-setup-story.jpg",
  healthcare: "/images/story-clinic-setup.jpg",
  manufacturing: "/images/story-factory-machine.jpg",
  agriculture: "/images/agri-iot-story.jpg",
  "architecture-construction": "/images/step-3-solve.jpg",
  "business-startup": "/images/hero-collaboration.jpg",
};

export const DEFAULT_PLATFORM_FEE = 299;

export const NANDED_LOCALITIES = [
  "Vazirabad",
  "Taroda Naka",
  "Shivaji Nagar",
  "CIDCO New Nanded",
  "MIDC Area Nanded",
  "Vishnupuri",
  "Itwara",
  "Degloor Naka",
  "Hingoli Gate",
  "Bhagya Nagar",
  "Kautha",
  "Wajegaon",
] as const;

export const PILOT_METRICS_TARGETS = {
  verifiedExperts: 30,
  registeredUsers: 100,
  submittedProblems: 50,
  successfulConnections: 30,
  completedConsultations: 20,
  responseRateTargetPct: 80,
} as const;

export const CONSULTATION_MODES = [
  { value: "ONLINE", label: "Online (Video / Call)" },
  { value: "IN_PERSON", label: "In-person (Nanded)" },
  { value: "HYBRID", label: "Online or In-person" },
] as const;

export const URGENCY_LEVELS = [
  { value: "LOW", label: "Flexible (2+ weeks)", color: "slate" },
  { value: "MEDIUM", label: "Standard (1–2 weeks)", color: "sky" },
  { value: "HIGH", label: "Priority (Within 3–5 days)", color: "amber" },
  { value: "URGENT", label: "Urgent (Within 24–48 hours)", color: "rose" },
] as const;

export const PROBLEM_STATUS_LABELS: Record<string, string> = {
  OPEN: "Open for Matches",
  MATCHED: "Experts Matched",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Resolved / Completed",
  CLOSED: "Closed",
};

export const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending Verification",
  UNDER_REVIEW: "Under Review",
  VERIFIED: "Verified Credentials",
  REJECTED: "Verification Declined",
};

export const LEGAL_DISCLOSURES = {
  matchingDisclaimer:
    "Verified badges show checked identity and degree/license documents. Platform matching is not a guarantee of professional outcomes.",
  healthcareDisclaimer:
    "Medical and healthcare guidance must be delivered solely by appropriately registered medical professionals.",
  legalDisclaimer:
    "Legal advice and representation must be provided only by appropriately qualified and authorised advocates.",
  financeDisclaimer:
    "Taxation, audit, and statutory accounting services must comply with applicable professional licensing rules.",
  confidentialityNotice:
    "Private requests and uploaded files are stored securely and shared only with experts you invite or unlock.",
} as const;

export function parseCsvModes(raw: string): string[] {
  return raw
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

export function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
