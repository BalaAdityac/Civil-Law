export interface AdvocateProfile {
  id: string;
  name: string;
  role: "Partner" | "Associate";
  enrolmentNumber: string;
  qualifications: string;
  practiceAreas: string[];
  reviewStatus: "NEEDS_COUNSEL_SIGN_OFF" | "VERIFIED";
}

export const FIRM_CONFIG = {
  name: process.env.NEXT_PUBLIC_FIRM_NAME || "Chambers — Civil Litigation & Advisory",
  shortName: "Civil Chambers",
  city: process.env.NEXT_PUBLIC_FIRM_CITY || "New Delhi",
  state: process.env.NEXT_PUBLIC_FIRM_STATE || "Delhi",
  country: "India",
  timezone: "Asia/Kolkata",
  contactEmail: process.env.NEXT_PUBLIC_FIRM_EMAIL || "intake@example-firm.invalid",
  grievanceOfficerEmail:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_EMAIL || "grievance@example-firm.invalid",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://civil-law-firm.vercel.app",
  owners: {
    intakeTriage: "NEEDS_COUNSEL_SIGN_OFF — Designate Managing Partner / Intake Lead",
    conflictClearance: "NEEDS_COUNSEL_SIGN_OFF — Designate Conflicts Partner",
    limitationDates: "NEEDS_COUNSEL_SIGN_OFF — Designate Litigation Partner",
  },
  // Placeholder roster — replace with verified advocate particulars before launch (BCI Rule 36).
  advocates: [
    {
      id: "adv-placeholder-1",
      name: "[Advocate Name — Partner]",
      role: "Partner",
      enrolmentNumber: "NEEDS_COUNSEL_SIGN_OFF",
      qualifications: "[e.g., LL.B., State Bar Council Enrolment]",
      practiceAreas: ["Contractual Disputes", "Corporate Litigation"],
      reviewStatus: "NEEDS_COUNSEL_SIGN_OFF",
    },
    {
      id: "adv-placeholder-2",
      name: "[Advocate Name — Senior Associate]",
      role: "Associate",
      enrolmentNumber: "NEEDS_COUNSEL_SIGN_OFF",
      qualifications: "[e.g., LL.B., State Bar Council Enrolment]",
      practiceAreas: ["Property & Land Tenure", "Torts & Compensation"],
      reviewStatus: "NEEDS_COUNSEL_SIGN_OFF",
    },
  ] satisfies AdvocateProfile[],
  noticeVersion: "2026-12-v1-draft",
} as const;

export const PRACTICE_AREAS_META = [
  {
    slug: "contractual-disputes",
    category: "contractual" as const,
    title: "Contractual Disputes",
    shortTitle: "Contractual Disputes",
    summary:
      "Factual information on civil representation for breach of contract, specific performance, rescission, and recovery claims under applicable Indian contract law.",
    scope: [
      "Breach of commercial and private agreements",
      "Specific performance and declaratory relief",
      "Rescission, restitution, and liquidated damages claims",
      "Pre-institution mediation assessments where applicable",
    ],
    statutoryNote: "NEEDS_ADVOCATE_REVIEW: Verify applicable Limitation Act, 1963 Schedule articles and Specific Relief Act, 1963 provisions.",
  },
  {
    slug: "property-land-tenure",
    category: "property" as const,
    title: "Property and Land Tenure",
    shortTitle: "Property & Land Tenure",
    summary:
      "Factual information on civil representation for title suits, possession recovery, boundary disputes, easements, and lease or tenure matters.",
    scope: [
      "Declaration of title and recovery of possession",
      "Boundary, easement, and partition suits",
      "Landlord-tenant and lease disputes",
      "Injunction proceedings affecting immovable property",
    ],
    statutoryNote: "NEEDS_ADVOCATE_REVIEW: Confirm state-specific land laws, registration statutes, and Limitation Act, 1963 articles.",
  },
  {
    slug: "torts-compensation",
    category: "tort" as const,
    title: "Torts and Compensation",
    shortTitle: "Torts & Compensation",
    summary:
      "Factual information on civil claims involving negligence, nuisance, defamation, trespass, and damages valuation.",
    scope: [
      "Negligence and civil liability claims",
      "Nuisance, trespass, and property damage proceedings",
      "Defamation and economic tort matters",
      "Quantification of compensatory claims and costs",
    ],
    statutoryNote: "NEEDS_ADVOCATE_REVIEW: Confirm exact tort classification and limitation triggers before filing.",
  },
  {
    slug: "corporate-litigation",
    category: "corporate" as const,
    title: "Corporate Litigation",
    shortTitle: "Corporate Litigation",
    summary:
      "Factual information on commercial suits, shareholder disputes, partnership dissolutions, and civil enforcement matters.",
    scope: [
      "Commercial suits under the Commercial Courts Act, 2015",
      "Shareholder, director, and joint-venture disputes",
      "Partnership dissolution and rendition of accounts",
      "Recovery and civil execution proceedings",
    ],
    statutoryNote: "NEEDS_ADVOCATE_REVIEW: Confirm Commercial Courts Act s. 12A pre-institution mediation obligations and special tribunal jurisdiction.",
  },
] as const;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
] as const;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB
