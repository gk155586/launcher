/**
 * Blueprint Slide 12: Transparent Rule-Based Expert Matching Engine
 *
 * Formula:
 *   Score = 0.40 * C + 0.25 * S + 0.15 * L + 0.10 * E + 0.10 * A
 *
 * Where each input is normalized to 0..100:
 *   C = Category & subcategory match
 *   S = Skill match & keyword alignment
 *   L = Location & consultation mode compatibility
 *   E = Experience & credential verification strength
 *   A = Availability & responsiveness score
 */

export interface MatchProblemInput {
  title: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  subcategoryId?: string | null;
  subcategoryName?: string | null;
  requiredSkills: string[];
  locationCity: string;
  locality?: string | null;
  modePreference: "ONLINE" | "IN_PERSON" | "HYBRID" | string;
}

export interface MatchExpertInput {
  id: string;
  userId: string;
  name: string;
  headline: string;
  bio: string;
  city: string;
  locality?: string | null;
  yearsExperience: number;
  consultationFee: number;
  pricingModel: string;
  consultationModes: string[];
  availabilityStatus: "AVAILABLE" | "BUSY" | "PAUSED" | string;
  responseRatePct: number;
  avgResponseHours: number;
  verificationStatus: "PENDING" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED" | string;
  verificationScope?: string | null;
  categories: Array<{
    categoryId: string;
    categoryName?: string;
    subcategoryId?: string | null;
    subcategoryName?: string | null;
  }>;
  skills: Array<{
    name: string;
    level?: string;
  }>;
  serviceAreas: Array<{
    city: string;
    locality: string;
  }>;
  avgRating?: number;
  reviewCount?: number;
}

export interface MatchScoreBreakdown {
  categoryScore: number; // 0..100 (weight 0.40)
  skillScore: number; // 0..100 (weight 0.25)
  locationScore: number; // 0..100 (weight 0.15)
  experienceScore: number; // 0..100 (weight 0.10)
  availabilityScore: number; // 0..100 (weight 0.10)
  totalScore: number; // 0..100 rounded
  matchedSkills: string[];
  reasons: string[];
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function computeExpertMatch(
  problem: MatchProblemInput,
  expert: MatchExpertInput
): MatchScoreBreakdown {
  const reasons: string[] = [];

  // 1. Category Match (C: 0..100)
  let categoryScore = 0;
  const exactSubMatch =
    Boolean(problem.subcategoryId) &&
    expert.categories.some(
      (c) =>
        c.categoryId === problem.categoryId &&
        c.subcategoryId === problem.subcategoryId
    );
  const parentCatMatch = expert.categories.some(
    (c) => c.categoryId === problem.categoryId
  );

  if (exactSubMatch) {
    categoryScore = 100;
    const catLabel = [problem.categoryName, problem.subcategoryName]
      .filter(Boolean)
      .join(" → ");
    reasons.push(
      catLabel
        ? `Exact specialization match in ${catLabel}`
        : "Exact category and subcategory match"
    );
  } else if (parentCatMatch) {
    categoryScore = 78;
    reasons.push(
      problem.categoryName
        ? `Covers ${problem.categoryName}`
        : "Matches primary problem category"
    );
  } else {
    // Check text overlap across headline/bio for cross-disciplinary problems
    const haystack = normalizeToken(`${expert.headline} ${expert.bio}`);
    const queryWords = normalizeToken(problem.title)
      .split(" ")
      .filter((w) => w.length > 3);
    const hits = queryWords.filter((w) => haystack.includes(w));
    categoryScore = Math.min(40, hits.length * 12);
    if (categoryScore >= 24) {
      reasons.push("Cross-disciplinary background aligns with problem context");
    }
  }

  // 2. Skill Match (S: 0..100)
  const expertSkillNorms = expert.skills.map((s) => ({
    raw: s.name,
    norm: normalizeToken(s.name),
  }));
  const expertText = normalizeToken(
    `${expert.headline} ${expert.bio} ${expert.skills.map((s) => s.name).join(" ")}`
  );
  const problemText = normalizeToken(`${problem.title} ${problem.description}`);

  const matchedSkills: string[] = [];
  const requestedSkills = problem.requiredSkills.filter((s) => s.trim().length > 0);

  for (const reqSkill of requestedSkills) {
    const reqNorm = normalizeToken(reqSkill);
    const directSkill = expertSkillNorms.find(
      (es) =>
        es.norm === reqNorm ||
        es.norm.includes(reqNorm) ||
        reqNorm.includes(es.norm)
    );
    if (directSkill) {
      matchedSkills.push(directSkill.raw);
    } else if (reqNorm.length > 2 && expertText.includes(reqNorm)) {
      matchedSkills.push(reqSkill);
    }
  }

  // Also check if expert skills appear directly in problem description
  for (const es of expertSkillNorms) {
    if (
      es.norm.length > 2 &&
      problemText.includes(es.norm) &&
      !matchedSkills.includes(es.raw)
    ) {
      matchedSkills.push(es.raw);
    }
  }

  let skillScore = 0;
  if (requestedSkills.length > 0) {
    const ratio = Math.min(1, matchedSkills.length / requestedSkills.length);
    skillScore = Math.round(ratio * 100);
  } else {
    skillScore = Math.min(100, matchedSkills.length * 30 + (parentCatMatch ? 40 : 10));
  }

  if (matchedSkills.length > 0) {
    reasons.push(
      `Matches skills: ${matchedSkills.slice(0, 4).join(", ")}`
    );
  }

  // 3. Location & Mode Compatibility (L: 0..100)
  let locationScore = 0;
  const expertSupportsOnline = expert.consultationModes.includes("ONLINE");
  const expertSupportsInPerson = expert.consultationModes.includes("IN_PERSON");
  const problemCityNorm = normalizeToken(problem.locationCity || "Nanded");
  const problemLocNorm = normalizeToken(problem.locality || "");

  const servesCity =
    normalizeToken(expert.city) === problemCityNorm ||
    expert.serviceAreas.some((a) => normalizeToken(a.city) === problemCityNorm);
  const servesLocality =
    Boolean(problemLocNorm) &&
    (normalizeToken(expert.locality || "") === problemLocNorm ||
      expert.serviceAreas.some(
        (a) =>
          normalizeToken(a.locality) === problemLocNorm ||
          normalizeToken(a.locality).includes("all nanded")
      ));

  if (problem.modePreference === "ONLINE") {
    if (expertSupportsOnline && servesCity) {
      locationScore = 100;
      reasons.push(`Available online and locally based in ${expert.city}`);
    } else if (expertSupportsOnline) {
      locationScore = 88;
      reasons.push("Supports online video consultations");
    } else {
      locationScore = servesCity ? 45 : 15;
    }
  } else if (problem.modePreference === "IN_PERSON") {
    if (expertSupportsInPerson && servesLocality) {
      locationScore = 100;
      reasons.push(`In-person service in ${problem.locality}, ${problem.locationCity}`);
    } else if (expertSupportsInPerson && servesCity) {
      locationScore = 85;
      reasons.push(`Available in-person across ${problem.locationCity}`);
    } else if (expertSupportsOnline) {
      locationScore = 40;
    }
  } else {
    // HYBRID
    if (servesLocality && (expertSupportsInPerson || expertSupportsOnline)) {
      locationScore = 100;
      reasons.push(`Serves ${problem.locality || problem.locationCity} (Online & In-person)`);
    } else if (servesCity) {
      locationScore = 90;
      reasons.push(`Based in ${expert.city} with flexible consultation mode`);
    } else if (expertSupportsOnline) {
      locationScore = 70;
      reasons.push("Available via online consultation");
    }
  }

  // 4. Experience & Credentials (E: 0..100)
  let experienceScore = Math.min(60, expert.yearsExperience * 5);
  if (expert.verificationStatus === "VERIFIED") {
    experienceScore += 40;
    reasons.push(
      `Verified credentials • ${expert.yearsExperience}+ yrs experience`
    );
  } else if (expert.verificationStatus === "UNDER_REVIEW") {
    experienceScore += 15;
  }
  experienceScore = Math.min(100, experienceScore);

  // 5. Availability & Responsiveness (A: 0..100)
  let availabilityScore = 0;
  if (expert.availabilityStatus === "AVAILABLE") {
    availabilityScore = Math.round(
      0.6 * 100 + 0.4 * Math.min(100, expert.responseRatePct)
    );
    reasons.push(
      `Available now • ${expert.responseRatePct}% response rate (~${expert.avgResponseHours}h)`
    );
  } else if (expert.availabilityStatus === "BUSY") {
    availabilityScore = Math.round(
      0.6 * 45 + 0.4 * Math.min(100, expert.responseRatePct)
    );
    reasons.push("Limited slots (Busy) — check response window");
  } else {
    availabilityScore = 0;
  }

  const weighted =
    0.4 * categoryScore +
    0.25 * skillScore +
    0.15 * locationScore +
    0.1 * experienceScore +
    0.1 * availabilityScore;

  return {
    categoryScore: Math.round(categoryScore),
    skillScore: Math.round(skillScore),
    locationScore: Math.round(locationScore),
    experienceScore: Math.round(experienceScore),
    availabilityScore: Math.round(availabilityScore),
    totalScore: Math.round(weighted),
    matchedSkills,
    reasons: reasons.slice(0, 4),
  };
}

export function rankExpertsForProblem<T extends MatchExpertInput>(
  problem: MatchProblemInput,
  experts: T[]
): Array<{ expert: T; match: MatchScoreBreakdown }> {
  return experts
    .filter((e) => e.availabilityStatus !== "PAUSED" && e.verificationStatus !== "REJECTED")
    .map((expert) => ({
      expert,
      match: computeExpertMatch(problem, expert),
    }))
    .sort((a, b) => {
      if (b.match.totalScore !== a.match.totalScore) {
        return b.match.totalScore - a.match.totalScore;
      }
      const aVerified = a.expert.verificationStatus === "VERIFIED" ? 1 : 0;
      const bVerified = b.expert.verificationStatus === "VERIFIED" ? 1 : 0;
      return bVerified - aVerified;
    });
}
