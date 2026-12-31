import assert from "node:assert/strict";
import { computeExpertMatch, rankExpertsForProblem } from "../matching";
import { analyzeProblemDescription } from "../assistant";

// Blueprint Slide 12 scenario:
// "I need help prototyping an automated agricultural irrigation machine."
const mockCategories = [
  {
    id: "cat-eng",
    name: "Engineering",
    slug: "engineering",
    subcategories: [
      { id: "sub-agri-eng", name: "Agricultural Engineering", slug: "agricultural-engineering" },
      { id: "sub-mech", name: "Mechanical & Prototyping", slug: "mechanical-prototyping" },
    ],
    skills: [{ name: "IoT & Sensors" }, { name: "Industrial Automation" }, { name: "Drip & Smart Irrigation" }],
  },
  {
    id: "cat-legal",
    name: "Legal",
    slug: "legal",
    subcategories: [{ id: "sub-reg", name: "Business Registration", slug: "business-registration" }],
    skills: [{ name: "FSSAI Licensing" }, { name: "Commercial Contracts" }],
  },
];

const suggestion = analyzeProblemDescription(
  "I need help prototyping an automated agricultural irrigation machine in Nanded.",
  mockCategories
);

assert.ok(suggestion, "Assistant should return suggestion");
assert.equal(suggestion.categoryId, "cat-eng", "Should classify into Engineering");
assert.ok(
  suggestion.extractedSkills.some((s) => s.toLowerCase().includes("iot") || s.toLowerCase().includes("irrigat")),
  "Should extract IoT or irrigation skill"
);

const matchedExpert = {
  id: "exp-1",
  userId: "u-1",
  name: "Er. Rohit Patil",
  headline: "Automation & Agri-Machinery Prototype Engineer",
  bio: "Designs IoT drip irrigation controllers and farm machinery prototypes in MIDC Nanded.",
  city: "Nanded",
  locality: "MIDC Area Nanded",
  yearsExperience: 9,
  consultationFee: 1200,
  pricingModel: "FIXED",
  consultationModes: ["ONLINE", "IN_PERSON"],
  availabilityStatus: "AVAILABLE",
  responseRatePct: 96,
  avgResponseHours: 4,
  verificationStatus: "VERIFIED",
  verificationScope: "Identity & B.E. Mechanical Degree Verified",
  categories: [
    {
      categoryId: "cat-eng",
      categoryName: "Engineering",
      subcategoryId: "sub-agri-eng",
      subcategoryName: "Agricultural Engineering",
    },
  ],
  skills: [
    { name: "IoT & Sensors" },
    { name: "Industrial Automation" },
    { name: "Drip & Smart Irrigation" },
  ],
  serviceAreas: [{ city: "Nanded", locality: "MIDC Area Nanded" }],
};

const unrelatedExpert = {
  ...matchedExpert,
  id: "exp-2",
  userId: "u-2",
  name: "Adv. Priya Kulkarni",
  headline: "Commercial Contracts Advocate",
  bio: "Handles agreements and registrations.",
  yearsExperience: 5,
  availabilityStatus: "BUSY",
  categories: [{ categoryId: "cat-legal", categoryName: "Legal", subcategoryId: "sub-reg" }],
  skills: [{ name: "Commercial Contracts" }],
};

const score1 = computeExpertMatch(
  {
    title: "Automated agricultural irrigation machine prototype",
    description: "Need IoT moisture sensors and automated valve controller in Nanded.",
    categoryId: "cat-eng",
    categoryName: "Engineering",
    subcategoryId: "sub-agri-eng",
    subcategoryName: "Agricultural Engineering",
    requiredSkills: ["IoT & Sensors", "Industrial Automation", "Drip & Smart Irrigation"],
    locationCity: "Nanded",
    locality: "MIDC Area Nanded",
    modePreference: "HYBRID",
  },
  matchedExpert
);

assert.equal(score1.categoryScore, 100);
assert.equal(score1.skillScore, 100);
assert.equal(score1.locationScore, 100);
assert.ok(score1.totalScore >= 90, `Expected high score >= 90, got ${score1.totalScore}`);

const ranked = rankExpertsForProblem(
  {
    title: "Automated agricultural irrigation machine prototype",
    description: "Need IoT moisture sensors and automated valve controller in Nanded.",
    categoryId: "cat-eng",
    categoryName: "Engineering",
    subcategoryId: "sub-agri-eng",
    subcategoryName: "Agricultural Engineering",
    requiredSkills: ["IoT & Sensors", "Industrial Automation"],
    locationCity: "Nanded",
    locality: "MIDC Area Nanded",
    modePreference: "HYBRID",
  },
  [unrelatedExpert, matchedExpert]
);

assert.equal(ranked[0]?.expert.id, "exp-1", "Engineering IoT expert must rank #1");
console.log("All matching & assistant unit tests passed!", {
  topScore: ranked[0]?.match.totalScore,
  secondScore: ranked[1]?.match.totalScore,
  reasons: ranked[0]?.match.reasons,
});
