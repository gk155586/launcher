/**
 * Rule-Based Problem Assistant
 */

export interface ProblemAssistantCategory {
  id: string;
  name: string;
  slug: string;
  subcategories: Array<{ id: string; name: string; slug: string }>;
  skills: Array<{ name: string }>;
}

export interface ProblemAssistantSuggestion {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  subcategoryId: string | null;
  subcategoryName: string | null;
  secondaryCategories: string[];
  extractedSkills: string[];
  suggestedUrgency: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  suggestedMode: "ONLINE" | "IN_PERSON" | "HYBRID";
  suggestedTitle: string;
  clarifiedSummary: string;
  clarifyingQuestions: string[];
}

const KEYWORD_CATEGORY_MAP: Record<string, string[]> = {
  "it-technology": [
    "website", "web", "app", "mobile", "software", "erp", "crm",
    "billing", "inventory", "ai", "cybersecurity", "cloud", "prototype",
    "code", "ecommerce", "whatsapp bot", "digital", "database",
  ],
  engineering: [
    "machine", "machinery", "prototype", "automated", "automation",
    "iot", "sensor", "motor", "electrical", "wiring", "solar",
    "mechanical", "cad", "cnc", "plc", "pcb", "electronics", "civil",
    "irrigation", "valve",
  ],
  legal: [
    "legal", "contract", "agreement", "license", "licence", "fssai",
    "trademark", "patent", "registration", "company", "llp",
    "partnership", "compliance", "notice", "advocate", "lawyer",
    "rent agreement", "labour law",
  ],
  "finance-accounting": [
    "gst", "tax", "itr", "audit", "accounting", "bookkeeping", "ca",
    "chartered", "tds", "loan", "funding", "project report", "cma",
    "balance sheet", "payroll", "finance", "pricing",
  ],
  hospitality: [
    "restaurant", "hotel", "cafe", "kitchen", "catering", "bakery",
    "menu", "food", "tourism", "resort", "chef", "hospitality",
    "cloud kitchen", "zomato", "swiggy", "ventilation",
  ],
  healthcare: [
    "clinic", "hospital", "pharmacy", "medical", "doctor", "patient",
    "nabh", "diagnostic", "lab", "pathology", "healthcare",
    "telemedicine", "dental", "ayurveda",
  ],
  manufacturing: [
    "factory", "manufacturing", "production", "packaging", "quality",
    "iso", "supplier", "midc", "dal mill", "cotton", "ginning",
    "oil mill", "bottling", "plant", "assembly", "warehouse",
  ],
  agriculture: [
    "agriculture", "agri", "farm", "drip", "irrigation", "crop",
    "soil", "tractor", "cold storage", "polyhouse", "greenhouse",
    "fertilizer", "seed", "dairy", "poultry", "fpo",
  ],
  "architecture-construction": [
    "architecture", "architect", "building", "construction", "interior",
    "floor plan", "vastu", "structural", "renovation", "contractor",
    "shed", "industrial shed", "showroom", "estimation", "boq",
  ],
  "business-startup": [
    "startup", "business", "marketing", "sales", "strategy", "branding",
    "franchise", "growth", "operations", "pitch", "market research",
    "go to market", "b2b", "distribution",
  ],
};

const SKILL_KEYWORDS: Array<{ keyword: string; skill: string }> = [
  { keyword: "iot", skill: "IoT & Sensors" },
  { keyword: "automat", skill: "Industrial Automation" },
  { keyword: "irrigat", skill: "Drip & Smart Irrigation" },
  { keyword: "prototype", skill: "Rapid Prototyping" },
  { keyword: "pcb", skill: "Embedded Electronics" },
  { keyword: "cad", skill: "CAD & Mechanical Design" },
  { keyword: "solar", skill: "Solar & Power Systems" },
  { keyword: "fssai", skill: "FSSAI Licensing" },
  { keyword: "kitchen", skill: "Commercial Kitchen Layout" },
  { keyword: "restaurant", skill: "Restaurant Operations" },
  { keyword: "gst", skill: "GST & Indirect Tax" },
  { keyword: "project report", skill: "Bank Loan Project Reports" },
  { keyword: "audit", skill: "Financial Audit" },
  { keyword: "contract", skill: "Commercial Contracts" },
  { keyword: "trademark", skill: "IP & Trademark Filing" },
  { keyword: "registration", skill: "Business Registration" },
  { keyword: "website", skill: "Web Application Development" },
  { keyword: "app", skill: "Mobile App Development" },
  { keyword: "billing", skill: "Billing & POS Systems" },
  { keyword: "inventory", skill: "Inventory Software" },
  { keyword: "ai", skill: "AI Workflow Automation" },
  { keyword: "packaging", skill: "Packaging Machinery" },
  { keyword: "iso", skill: "Quality & ISO Compliance" },
  { keyword: "nabh", skill: "NABH Clinic Compliance" },
  { keyword: "clinic", skill: "Clinic Operations Setup" },
  { keyword: "interior", skill: "Commercial Interior Design" },
  { keyword: "structural", skill: "Structural Engineering" },
  { keyword: "marketing", skill: "Local Digital Marketing" },
  { keyword: "strategy", skill: "Business Model & Strategy" },
];

export function analyzeProblemDescription(
  rawText: string,
  categories: ProblemAssistantCategory[]
): ProblemAssistantSuggestion | null {
  if (categories.length === 0) return null;

  const text = rawText.toLowerCase();
  const scores = categories.map((cat) => {
    const keywords = KEYWORD_CATEGORY_MAP[cat.slug] ?? [];
    let score = 0;
    for (const kw of keywords) {
      if (text.includes(kw)) {
        score += kw.includes(" ") ? 3 : 2;
      }
    }
    if (text.includes(cat.name.toLowerCase())) score += 4;
    for (const sub of cat.subcategories) {
      if (text.includes(sub.name.toLowerCase())) score += 4;
    }
    for (const sk of cat.skills) {
      if (text.includes(sk.name.toLowerCase())) score += 3;
    }
    return { cat, score };
  });

  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const primaryCat = top.score > 0 ? top.cat : categories[categories.length - 1];

  const secondaryCategories = scores
    .slice(1, 3)
    .filter((s) => s.score >= 2)
    .map((s) => s.cat.name);

  let bestSub: { id: string; name: string } | null =
    primaryCat.subcategories[0] ?? null;
  let bestSubScore = -1;
  for (const sub of primaryCat.subcategories) {
    const words = sub.name
      .toLowerCase()
      .split(/[\s,&/]+/)
      .filter((w) => w.length > 2);
    let subScore = 0;
    for (const w of words) {
      if (text.includes(w)) subScore += 2;
    }
    if (subScore > bestSubScore) {
      bestSubScore = subScore;
      bestSub = sub;
    }
  }

  const extracted = new Set<string>();
  for (const entry of SKILL_KEYWORDS) {
    if (text.includes(entry.keyword)) extracted.add(entry.skill);
  }
  for (const sk of primaryCat.skills) {
    const tokens = sk.name.toLowerCase().split(/[\s&/]+/);
    if (tokens.some((t) => t.length > 3 && text.includes(t))) {
      extracted.add(sk.name);
    }
  }
  if (extracted.size === 0) {
    primaryCat.skills.slice(0, 3).forEach((s) => extracted.add(s.name));
  }

  let suggestedUrgency: "LOW" | "MEDIUM" | "HIGH" | "URGENT" = "MEDIUM";
  if (/\b(urgent|immediately|today|asap|emergency|stopped|breakdown|notice)\b/.test(text)) {
    suggestedUrgency = "URGENT";
  } else if (/\b(this week|soon|priority|launching|inspection|within days)\b/.test(text)) {
    suggestedUrgency = "HIGH";
  } else if (/\b(exploring|planning|next month|long term)\b/.test(text)) {
    suggestedUrgency = "LOW";
  }

  let suggestedMode: "ONLINE" | "IN_PERSON" | "HYBRID" = "HYBRID";
  if (/\b(site visit|factory|workshop|kitchen|building|clinic|farm|inspection|midc|wiring|machine)\b/.test(text)) {
    suggestedMode = "IN_PERSON";
  }

  const cleaned = rawText.trim().replace(/\s+/g, " ");
  const firstSentence = cleaned.split(/[.!?\n]/)[0]?.trim() || cleaned;
  const suggestedTitle =
    firstSentence.length > 82
      ? `${firstSentence.slice(0, 79).trim()}...`
      : firstSentence || `${primaryCat.name} Help Request`;

  const skillsList = Array.from(extracted).slice(0, 5);

  return {
    categoryId: primaryCat.id,
    categoryName: primaryCat.name,
    categorySlug: primaryCat.slug,
    subcategoryId: bestSub?.id ?? null,
    subcategoryName: bestSub?.name ?? null,
    secondaryCategories,
    extractedSkills: skillsList,
    suggestedUrgency,
    suggestedMode,
    suggestedTitle,
    clarifiedSummary: `Domain: ${primaryCat.name}${bestSub ? ` (${bestSub.name})` : ""} • Skills: ${skillsList.join(", ")}`,
    clarifyingQuestions: [
      "What have you already tried so far?",
      "Do you need an on-site visit in Nanded or is an online call enough?",
    ],
  };
}
