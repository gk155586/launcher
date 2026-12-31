import { PrismaClient } from "../src/generated/prisma";
import { hashPassword } from "../src/lib/auth";
import { DEFAULT_PLATFORM_FEE, LEGAL_DISCLOSURES } from "../src/lib/constants";

const prisma = new PrismaClient();

const CATEGORIES_SEED = [
  {
    name: "IT & Technology",
    slug: "it-technology",
    description: "Websites, mobile apps, billing software, AI workflows, and digital prototypes.",
    icon: "laptop",
    sortOrder: 1,
    subcategories: [
      { name: "Web & App Development", slug: "web-app-development" },
      { name: "Billing, ERP & Automation", slug: "billing-erp-automation" },
      { name: "AI & Cybersecurity", slug: "ai-cybersecurity" },
    ],
    skills: ["Web Application Development", "Mobile App Development", "Billing & POS Systems", "Inventory Software", "AI Workflow Automation", "Cybersecurity Audit"],
  },
  {
    name: "Engineering",
    slug: "engineering",
    description: "Mechanical, electrical, civil, electronics, IoT hardware, and machine automation.",
    icon: "cpu",
    sortOrder: 2,
    subcategories: [
      { name: "Agricultural Engineering", slug: "agricultural-engineering" },
      { name: "Mechanical & Prototyping", slug: "mechanical-prototyping" },
      { name: "Electrical & Solar Systems", slug: "electrical-solar-systems" },
    ],
    skills: ["IoT & Sensors", "Industrial Automation", "Rapid Prototyping", "CAD & Mechanical Design", "Embedded Electronics", "Solar & Power Systems"],
  },
  {
    name: "Legal",
    slug: "legal",
    description: "Business registration, FSSAI/Shop Act licensing, contracts, and trademarks.",
    icon: "scale",
    disclaimer: LEGAL_DISCLOSURES.legalDisclaimer,
    sortOrder: 3,
    subcategories: [
      { name: "Business Registration & Licensing", slug: "business-registration-licensing" },
      { name: "Commercial Contracts & Notices", slug: "commercial-contracts-notices" },
      { name: "Trademarks & Compliance", slug: "trademarks-compliance" },
    ],
    skills: ["Business Registration", "FSSAI Licensing", "Commercial Contracts", "IP & Trademark Filing", "Labour Law Compliance"],
  },
  {
    name: "Finance & Accounting",
    slug: "finance-accounting",
    description: "GST filings, bookkeeping, taxation, bank loan project reports, and audits.",
    icon: "calculator",
    disclaimer: LEGAL_DISCLOSURES.financeDisclaimer,
    sortOrder: 4,
    subcategories: [
      { name: "GST, Tax & Bookkeeping", slug: "gst-tax-bookkeeping" },
      { name: "Bank Loans & Project Reports", slug: "bank-loans-project-reports" },
      { name: "Audit & Startup Finance", slug: "audit-startup-finance" },
    ],
    skills: ["GST & Indirect Tax", "Bank Loan Project Reports", "Financial Audit", "Bookkeeping & Tally", "Income Tax Advisory"],
  },
  {
    name: "Hospitality",
    slug: "hospitality",
    description: "Restaurants, hotels, commercial kitchens, catering SOPs, and vendor sourcing.",
    icon: "utensils",
    sortOrder: 5,
    subcategories: [
      { name: "Restaurant & Cloud Kitchen Setup", slug: "restaurant-cloud-kitchen-setup" },
      { name: "Hotel & Catering Operations", slug: "hotel-catering-operations" },
      { name: "Food Safety & Vendor Sourcing", slug: "food-safety-vendor-sourcing" },
    ],
    skills: ["Commercial Kitchen Layout", "Restaurant Operations", "Menu Costing & SOPs", "Hospitality Vendor Sourcing"],
  },
  {
    name: "Healthcare",
    slug: "healthcare",
    description: "Clinic operations, diagnostic labs, NABH readiness, and healthcare software.",
    icon: "heart-pulse",
    disclaimer: LEGAL_DISCLOSURES.healthcareDisclaimer,
    sortOrder: 6,
    subcategories: [
      { name: "Clinic & Diagnostic Setup", slug: "clinic-diagnostic-setup" },
      { name: "Healthcare Quality & NABH", slug: "healthcare-quality-nabh" },
      { name: "HealthTech & Pharmacy Systems", slug: "healthtech-pharmacy-systems" },
    ],
    skills: ["Clinic Operations Setup", "NABH Clinic Compliance", "Diagnostic Lab Workflow", "HealthTech Integration"],
  },
  {
    name: "Manufacturing",
    slug: "manufacturing",
    description: "Packaging lines, machinery troubleshooting, production quality, and MIDC suppliers.",
    icon: "factory",
    sortOrder: 7,
    subcategories: [
      { name: "Machinery & Plant Maintenance", slug: "machinery-plant-maintenance" },
      { name: "Packaging & Quality Systems", slug: "packaging-quality-systems" },
      { name: "Supplier & MIDC Operations", slug: "supplier-midc-operations" },
    ],
    skills: ["Packaging Machinery", "Quality & ISO Compliance", "Dal & Agro Mill Operations", "Supplier Audit & Sourcing"],
  },
  {
    name: "Agriculture",
    slug: "agriculture",
    description: "Drip irrigation, cold storage, FPO advisory, and farm automation.",
    icon: "sprout",
    sortOrder: 8,
    subcategories: [
      { name: "Drip & Smart Irrigation", slug: "drip-smart-irrigation" },
      { name: "Agri-Processing & Cold Chain", slug: "agri-processing-cold-chain" },
      { name: "FPO & Farm Business Advisory", slug: "fpo-farm-business-advisory" },
    ],
    skills: ["Drip & Smart Irrigation", "Cold Storage Setup", "FPO Business Planning", "Polyhouse & Soil Tech"],
  },
  {
    name: "Architecture & Construction",
    slug: "architecture-construction",
    description: "Showroom interiors, industrial sheds, structural plans, and BOQ estimates.",
    icon: "building-2",
    sortOrder: 9,
    subcategories: [
      { name: "Commercial & Showroom Interiors", slug: "commercial-showroom-interiors" },
      { name: "Industrial Sheds & Structural", slug: "industrial-sheds-structural" },
      { name: "BOQ, Estimation & Execution", slug: "boq-estimation-execution" },
    ],
    skills: ["Commercial Interior Design", "Structural Engineering", "Industrial Shed Planning", "BOQ & Cost Estimation"],
  },
  {
    name: "Business & Startup",
    slug: "business-startup",
    description: "Go-to-market plans, distribution, local marketing, and operations setup.",
    icon: "trending-up",
    sortOrder: 10,
    subcategories: [
      { name: "Go-To-Market & Distribution", slug: "go-to-market-distribution" },
      { name: "Local Marketing & Branding", slug: "local-marketing-branding" },
      { name: "Operations & SOP Design", slug: "operations-sop-design" },
    ],
    skills: ["Business Model & Strategy", "Local Digital Marketing", "B2B Distribution Strategy", "Operations SOPs"],
  },
];

const STARTER_EXPERTS_SEED = [
  {
    name: "Er. Pranav Deshmukh",
    email: "pranav.it@nandedsetu-expert.local",
    phone: "+91 98220 11001",
    locality: "Vazirabad",
    categorySlug: "it-technology",
    subcategorySlug: "billing-erp-automation",
    headline: "GST Billing, Tally Sync & Custom Store Software Specialist",
    bio: "Helps Nanded wholesalers, clinics, and retail stores set up barcode billing, TallyPrime integration, and WhatsApp order automation.",
    qualifications: "B.E. Computer Science & Engineering",
    licences: null,
    yearsExperience: 7,
    modes: "ONLINE,IN_PERSON",
    skills: ["Billing & POS Systems", "Inventory Software", "Web Application Development"],
    serviceLocalities: ["Vazirabad", "Shivaji Nagar", "Itwara"],
  },
  {
    name: "Er. Suhas Kulkarni",
    email: "suhas.eng@nandedsetu-expert.local",
    phone: "+91 98220 11002",
    locality: "MIDC Area Nanded",
    categorySlug: "engineering",
    subcategorySlug: "agricultural-engineering",
    headline: "IoT Farm Automation, Solar Pump & Industrial Control Engineer",
    bio: "Builds soil-moisture automated drip valves, solar backup controllers, and PLC panel diagnostics for farms and MIDC units around Nanded.",
    qualifications: "B.E. Mechanical & Industrial Automation",
    licences: "Chartered Engineer (IEI)",
    yearsExperience: 9,
    modes: "IN_PERSON,ONLINE",
    skills: ["IoT & Sensors", "Industrial Automation", "Solar & Power Systems"],
    serviceLocalities: ["MIDC Area Nanded", "Vishnupuri", "Vazirabad"],
  },
  {
    name: "Adv. Snehal Patil",
    email: "snehal.legal@nandedsetu-expert.local",
    phone: "+91 98220 11003",
    locality: "Shivaji Nagar",
    categorySlug: "legal",
    subcategorySlug: "business-registration-licensing",
    headline: "Business Advocate • FSSAI, Shop Act, Partnerships & Notices",
    bio: "Assists Nanded shop owners, restaurants, and founders with FSSAI licences, Gumasta Shop Act, rental agreements, and trademark filings.",
    qualifications: "LL.B., M.Com",
    licences: "Bar Council of Maharashtra & Goa",
    yearsExperience: 8,
    modes: "IN_PERSON,ONLINE",
    skills: ["Business Registration", "FSSAI Licensing", "Commercial Contracts"],
    serviceLocalities: ["Shivaji Nagar", "Vazirabad", "Cidco Nanded"],
  },
  {
    name: "CA Rajeshwari Joshi",
    email: "rajeshwari.ca@nandedsetu-expert.local",
    phone: "+91 98220 11004",
    locality: "Taroda Naka",
    categorySlug: "finance-accounting",
    subcategorySlug: "gst-tax-bookkeeping",
    headline: "Chartered Accountant • GST Reconciliation, Audits & CMA Loan Reports",
    bio: "Guides MSMEs, traders, and agro mills in Nanded through monthly GSTR-2B reconciliation, tax compliance, and Mudra/bank project reports.",
    qualifications: "FCA (Chartered Accountant)",
    licences: "ICAI Practicing Member",
    yearsExperience: 11,
    modes: "IN_PERSON,ONLINE",
    skills: ["GST & Indirect Tax", "Bank Loan Project Reports", "Financial Audit"],
    serviceLocalities: ["Taroda Naka", "Vazirabad", "MIDC Area Nanded"],
  },
  {
    name: "Chef Amol Shinde",
    email: "amol.hospitality@nandedsetu-expert.local",
    phone: "+91 98220 11005",
    locality: "Vazirabad",
    categorySlug: "hospitality",
    subcategorySlug: "restaurant-cloud-kitchen-setup",
    headline: "Commercial Kitchen Layout, Menu Costing & Restaurant Launch Consultant",
    bio: "Designs zero-bottleneck kitchen equipment layouts, exhaust/LPG plans, food-costing sheets, and staff SOPs for Nanded restaurants and cafes.",
    qualifications: "B.Sc. Hospitality & Hotel Administration",
    licences: "FoSTaC Food Safety Supervisor",
    yearsExperience: 10,
    modes: "IN_PERSON",
    skills: ["Commercial Kitchen Layout", "Restaurant Operations", "Menu Costing & SOPs"],
    serviceLocalities: ["Vazirabad", "Airport Road Nanded", "Shivaji Nagar"],
  },
  {
    name: "Dr. Manjusha Chavan",
    email: "manjusha.health@nandedsetu-expert.local",
    phone: "+91 98220 11006",
    locality: "Peer Burhan Nagar",
    categorySlug: "healthcare",
    subcategorySlug: "clinic-diagnostic-setup",
    headline: "Clinic Operations, Diagnostic Workflow & NABH Readiness Advisor",
    bio: "Helps Nanded doctors and pathology labs structure OPD token queues, bio-medical waste compliance, and NABH entry-level accreditation.",
    qualifications: "Master of Hospital Administration (MHA)",
    licences: "NABH Internal Assessor Certified",
    yearsExperience: 8,
    modes: "ONLINE,IN_PERSON",
    skills: ["Clinic Operations Setup", "NABH Clinic Compliance", "Diagnostic Lab Workflow"],
    serviceLocalities: ["Peer Burhan Nagar", "Vazirabad", "Ganesh Nagar"],
  },
  {
    name: "Er. Vikram Jadhav",
    email: "vikram.mfg@nandedsetu-expert.local",
    phone: "+91 98220 11007",
    locality: "MIDC Area Nanded",
    categorySlug: "manufacturing",
    subcategorySlug: "machinery-plant-maintenance",
    headline: "Packaging Line, Dal Mill Maintenance & Quality Troubleshooter",
    bio: "On-site troubleshooting for form-fill-seal packaging leaks, pneumatic sealing faults, and grain/dal mill throughput optimization in MIDC.",
    qualifications: "B.E. Production & Industrial Engineering",
    licences: null,
    yearsExperience: 12,
    modes: "IN_PERSON",
    skills: ["Packaging Machinery", "Dal & Agro Mill Operations", "Quality & ISO Compliance"],
    serviceLocalities: ["MIDC Area Nanded", "Degloor Naka", "Nanded City"],
  },
  {
    name: "Dr. Santosh Suryawanshi",
    email: "santosh.agri@nandedsetu-expert.local",
    phone: "+91 98220 11008",
    locality: "Vishnupuri",
    categorySlug: "agriculture",
    subcategorySlug: "drip-smart-irrigation",
    headline: "Drip Design, Cold Storage Feasibility & FPO Setup Advisor",
    bio: "Advises Nanded growers and FPOs on pressure-compensated drip hydraulics, grading-packhouse setup, and horticulture cold-room sizing.",
    qualifications: "M.Sc. Agriculture (Agronomy)",
    licences: null,
    yearsExperience: 9,
    modes: "IN_PERSON,ONLINE",
    skills: ["Drip & Smart Irrigation", "Cold Storage Setup", "FPO Business Planning"],
    serviceLocalities: ["Vishnupuri", "Cidco Nanded", "Nanded City"],
  },
  {
    name: "Ar. Neha Sawant",
    email: "neha.arch@nandedsetu-expert.local",
    phone: "+91 98220 11009",
    locality: "Ganesh Nagar",
    categorySlug: "architecture-construction",
    subcategorySlug: "commercial-showroom-interiors",
    headline: "Architect • Retail Showrooms, Industrial Sheds & BOQ Costing",
    bio: "Creates space-efficient retail interiors, clinic waiting layouts, warehouse truss plans, and transparent contractor BOQs in Nanded.",
    qualifications: "B.Arch, M.Plan",
    licences: "Council of Architecture (COA)",
    yearsExperience: 7,
    modes: "IN_PERSON,ONLINE",
    skills: ["Commercial Interior Design", "Industrial Shed Planning", "BOQ & Cost Estimation"],
    serviceLocalities: ["Ganesh Nagar", "Vazirabad", "Taroda Naka"],
  },
  {
    name: "Rohan More",
    email: "rohan.startup@nandedsetu-expert.local",
    phone: "+91 98220 11010",
    locality: "Cidco Nanded",
    categorySlug: "business-startup",
    subcategorySlug: "go-to-market-distribution",
    headline: "MSME Growth, Local Distribution & Retail Marketing Strategist",
    bio: "Helps new Nanded brands build dealer distribution across Marathwada, set staff SOPs, and launch practical hyperlocal marketing campaigns.",
    qualifications: "MBA Marketing & Operations",
    licences: null,
    yearsExperience: 6,
    modes: "ONLINE,IN_PERSON",
    skills: ["Business Model & Strategy", "Local Digital Marketing", "B2B Distribution Strategy"],
    serviceLocalities: ["Cidco Nanded", "Vazirabad", "Shivaji Nagar"],
  },
];

async function main() {
  console.log("Initializing NandedSetu database...");

  // 1. Ensure PlatformSetting exists (Single Admin-Managed Fee)
  await prisma.platformSetting.upsert({
    where: { id: "global" },
    create: {
      id: "global",
      platformConnectionFee: DEFAULT_PLATFORM_FEE,
      currency: "INR",
      feeDescription:
        "One-time platform access fee to unlock verified expert phone, WhatsApp & email details.",
    },
    update: {},
  });

  // 2. Seed Categories, Subcategories, and Skills idempotently
  for (const cat of CATEGORIES_SEED) {
    const createdCat = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        icon: cat.icon,
        disclaimer: cat.disclaimer ?? null,
        sortOrder: cat.sortOrder,
      },
      update: {
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        disclaimer: cat.disclaimer ?? null,
        sortOrder: cat.sortOrder,
      },
    });

    for (const sub of cat.subcategories) {
      await prisma.subcategory.upsert({
        where: {
          categoryId_slug: {
            categoryId: createdCat.id,
            slug: sub.slug,
          },
        },
        create: {
          categoryId: createdCat.id,
          name: sub.name,
          slug: sub.slug,
        },
        update: { name: sub.name },
      });
    }

    for (const skillName of cat.skills) {
      const slug = skillName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      await prisma.skill.upsert({
        where: { slug },
        create: { name: skillName, slug, categoryId: createdCat.id },
        update: {},
      });
    }
  }

  // 3. Ensure Single Unique Admin Account exists
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@nandedsetu.in").trim().toLowerCase();
  const adminName = process.env.ADMIN_NAME || "NandedSetu Coordinator";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@2026!ChangeMe";

  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        emailVerifiedAt: new Date(),
        passwordHash: hashPassword(adminPassword),
        role: "ADMIN",
        businessName: "NandedSetu Operations",
        city: "Nanded",
        locality: "Vazirabad",
        consentAcceptedAt: new Date(),
      },
    });
  }

  // 4. Seed Starter Verified Nanded Specialists only on an empty directory
  const existingExpertCount = await prisma.expertProfile.count();
  if (existingExpertCount === 0) {
    const starterHash = hashPassword("Expert@2026!Nanded");
    for (const exp of STARTER_EXPERTS_SEED) {
      const userRow = await prisma.user.upsert({
        where: { email: exp.email },
        create: {
          name: exp.name,
          email: exp.email,
          emailVerifiedAt: new Date(),
          passwordHash: starterHash,
          role: "EXPERT",
          phone: exp.phone,
          whatsappNumber: exp.phone,
          city: "Nanded",
          locality: exp.locality,
          consentAcceptedAt: new Date(),
        },
        update: {
          name: exp.name,
          phone: exp.phone,
          whatsappNumber: exp.phone,
          locality: exp.locality,
        },
      });

      const catRow = await prisma.category.findUnique({
        where: { slug: exp.categorySlug },
        include: { subcategories: true },
      });
      if (!catRow) continue;

      const subRow = catRow.subcategories.find((s) => s.slug === exp.subcategorySlug);

      const profile = await prisma.expertProfile.upsert({
        where: { userId: userRow.id },
        create: {
          userId: userRow.id,
          headline: exp.headline,
          bio: exp.bio,
          qualifications: exp.qualifications,
          licences: exp.licences,
          yearsExperience: exp.yearsExperience,
          consultationFee: 0,
          pricingModel: "PLATFORM_FEE",
          consultationModes: exp.modes,
          availabilityStatus: "AVAILABLE",
          verificationStatus: "VERIFIED",
          verificationScope: "Identity & Credential Checked",
          verifiedAt: new Date(),
          publishContactConsent: false,
          whatsappConsent: true,
        },
        update: {
          headline: exp.headline,
          bio: exp.bio,
          qualifications: exp.qualifications,
          licences: exp.licences,
          yearsExperience: exp.yearsExperience,
          consultationModes: exp.modes,
          verificationStatus: "VERIFIED",
          verificationScope: "Identity & Credential Checked",
        },
      });

      if (subRow) {
        await prisma.expertCategory.upsert({
          where: {
            expertId_categoryId_subcategoryId: {
              expertId: profile.id,
              categoryId: catRow.id,
              subcategoryId: subRow.id,
            },
          },
          create: {
            expertId: profile.id,
            categoryId: catRow.id,
            subcategoryId: subRow.id,
          },
          update: {},
        });
      }

      for (const skName of exp.skills) {
        const skRow = await prisma.skill.findFirst({ where: { name: skName } });
        if (skRow) {
          await prisma.expertSkill.upsert({
            where: {
              expertId_skillId: { expertId: profile.id, skillId: skRow.id },
            },
            create: { expertId: profile.id, skillId: skRow.id, level: "EXPERT" },
            update: {},
          });
        }
      }

      const existingAreas = await prisma.serviceArea.count({ where: { expertId: profile.id } });
      if (existingAreas === 0) {
        await prisma.serviceArea.createMany({
          data: exp.serviceLocalities.map((loc) => ({
            expertId: profile.id,
            city: "Nanded",
            locality: loc,
            radiusKm: 20,
          })),
        });
      }
    }
  }

  console.log(
    `NandedSetu setup finished (10 categories + ${STARTER_EXPERTS_SEED.length} verified starter Nanded experts + PlatformSetting + Single Admin).`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
