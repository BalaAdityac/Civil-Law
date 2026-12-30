import type {
  AuditLogEntry,
  BookingRecord,
  CourtHoliday,
  LimitationRule,
  MatterRecord,
} from "./types";
import { DEFAULT_LIMITATION_RULES } from "./statute";

/**
 * STRICTLY SYNTHETIC, NON-PII DEMO FIXTURES.
 * Never store real client names, emails, phones, or privileged summaries here.
 */
export const SYNTHETIC_DEMO_RULES: LimitationRule[] = DEFAULT_LIMITATION_RULES;

export const SYNTHETIC_COURT_HOLIDAYS: CourtHoliday[] = [
  // No real court holiday dates are fabricated.
  // Populate verified court gazette notifications via partner review before launch.
];

export const SYNTHETIC_DEMO_MATTERS: MatterRecord[] = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    referenceNumber: "CV-2026-DEMO01",
    clientName: "[Synthetic Client Alpha]",
    clientOrganization: "Demo Traders Pvt Ltd",
    clientEmail: "demo-client-1@example.invalid",
    clientPhone: "+91-00000-00001",
    preferredTimezone: "Asia/Kolkata",
    practiceArea: "contractual",
    claimType: "Supply agreement breach (synthetic)",
    matterSummary:
      "Synthetic test record representing a commercial supply agreement claim awaiting counsel review and rule approval.",
    damages: {
      principalPaise: 45_000_000, // ₹4,50,000
      interestPaise: 4_500_000, // ₹45,000
      consequentialLossPaise: 0,
      costsPaise: 2_500_000, // ₹25,000
    },
    pecuniaryJurisdictionNote: "NEEDS_ADVOCATE_REVIEW",
    territorialJurisdictionNote: "NEEDS_ADVOCATE_REVIEW",
    commercialSuitS12aRequired: true,
    urgentInterimReliefSought: false,
    mediationStatus: "required_pending",
    limitationRuleId: "rule-contract-v1",
    limitationRuleCode: "LIM_CONTRACT_GENERAL",
    limitationRuleVersion: 1,
    computedLimitationDate: null,
    limitationBasis:
      "LIM_CONTRACT_GENERAL v1 is NEEDS_ADVOCATE_REVIEW. An enrolled advocate must verify the applicable statutory period.",
    priority: "manual_review",
    priorityDriver: "unapproved_rule",
    needsManualReview: true,
    status: "under_review",
    assignedTo: "demo-associate-1",
    internalNotes: "Synthetic demo note — no privileged client data.",
    conflictStatus: "pending",
    legalHold: false,
    parties: [
      {
        id: "p-demo-101-c",
        matterId: "00000000-0000-4000-8000-000000000101",
        role: "client",
        fullName: "Demo Traders Pvt Ltd",
        normalizedName: "demo traders",
      },
      {
        id: "p-demo-101-o",
        matterId: "00000000-0000-4000-8000-000000000101",
        role: "opposing",
        fullName: "Sample Logistics LLP",
        normalizedName: "sample logistics",
      },
    ],
    conflictCheck: {
      id: "cc-demo-101",
      matterId: "00000000-0000-4000-8000-000000000101",
      status: "pending",
      riskScore: "low",
      matches: [],
      createdAt: "2026-12-01T09:00:00.000Z",
    },
    timelineEvents: [
      {
        id: "te-demo-101-1",
        matterId: "00000000-0000-4000-8000-000000000101",
        eventType: "cause_of_action",
        eventDate: "2024-08-15",
        isDateUncertain: false,
        description: "Synthetic alleged breach date",
        createdAt: "2026-12-01T09:00:00.000Z",
      },
      {
        id: "te-demo-101-2",
        matterId: "00000000-0000-4000-8000-000000000101",
        eventType: "written_acknowledgment",
        eventDate: "2025-11-10",
        isDateUncertain: false,
        description: "Synthetic written acknowledgment entry",
        createdAt: "2026-12-01T09:00:00.000Z",
      },
    ],
    documents: [],
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    referenceNumber: "CV-2026-DEMO02",
    clientName: "[Synthetic Client Beta]",
    clientOrganization: "Example Estate Trust",
    clientEmail: "demo-client-2@example.invalid",
    clientPhone: "+91-00000-00002",
    preferredTimezone: "Asia/Kolkata",
    practiceArea: "property",
    claimType: "Title declaration (synthetic)",
    matterSummary:
      "Synthetic test record with an uncertain cause-of-action date and a potential conflict match against Sample Logistics LLP.",
    damages: {
      principalPaise: 120_000_000, // ₹12,00,000
      interestPaise: 0,
      consequentialLossPaise: 0,
      costsPaise: 5_000_000, // ₹50,000
    },
    pecuniaryJurisdictionNote: "NEEDS_ADVOCATE_REVIEW",
    territorialJurisdictionNote: "NEEDS_ADVOCATE_REVIEW",
    commercialSuitS12aRequired: false,
    urgentInterimReliefSought: true,
    mediationStatus: "not_applicable",
    limitationRuleId: "rule-property-v1",
    limitationRuleCode: "LIM_PROPERTY_TITLE",
    limitationRuleVersion: 1,
    computedLimitationDate: null,
    limitationBasis:
      "Cause-of-action date is uncertain and rule is NEEDS_ADVOCATE_REVIEW. Flagged for manual review.",
    priority: "manual_review",
    priorityDriver: "missing_or_uncertain_dates",
    needsManualReview: true,
    status: "conflict_review",
    assignedTo: null,
    conflictStatus: "potential_match",
    legalHold: false,
    parties: [
      {
        id: "p-demo-102-c",
        matterId: "00000000-0000-4000-8000-000000000102",
        role: "client",
        fullName: "Example Estate Trust",
        normalizedName: "example estate",
      },
      {
        id: "p-demo-102-o",
        matterId: "00000000-0000-4000-8000-000000000102",
        role: "opposing",
        fullName: "Sample Logistics Private Limited",
        normalizedName: "sample logistics",
      },
    ],
    conflictCheck: {
      id: "cc-demo-102",
      matterId: "00000000-0000-4000-8000-000000000102",
      status: "potential_match",
      riskScore: "high",
      matches: [
        {
          matchedPartyId: "p-demo-101-o",
          matchedMatterRef: "CV-2026-DEMO01",
          matchedRole: "opposing",
          matchedName: "Sample Logistics LLP",
          inputName: "Sample Logistics Private Limited",
          similarityScore: 1,
          matchReason: "normalized_exact",
        },
      ],
      createdAt: "2026-12-10T09:00:00.000Z",
    },
    timelineEvents: [
      {
        id: "te-demo-102-1",
        matterId: "00000000-0000-4000-8000-000000000102",
        eventType: "cause_of_action",
        eventDate: null,
        isDateUncertain: true,
        description: "Synthetic boundary dispute discovery date uncertain",
        createdAt: "2026-12-10T09:00:00.000Z",
      },
    ],
    documents: [],
    createdAt: "2026-12-10T09:00:00.000Z",
    updatedAt: "2026-12-10T09:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    referenceNumber: "CV-2026-DEMO03",
    clientName: "[Synthetic Client Gamma]",
    clientOrganization: "Test Holdings Ltd",
    clientEmail: "demo-client-3@example.invalid",
    clientPhone: "+91-00000-00003",
    preferredTimezone: "Asia/Kolkata",
    practiceArea: "corporate",
    claimType: "Shareholder claim (synthetic)",
    matterSummary:
      "Synthetic record demonstrating a partner-assigned filed matter restricted from clerk views.",
    damages: {
      principalPaise: 250_000_000, // ₹25,00,000
      interestPaise: 12_000_000,
      consequentialLossPaise: 8_000_000,
      costsPaise: 10_000_000,
    },
    commercialSuitS12aRequired: true,
    urgentInterimReliefSought: false,
    mediationStatus: "non_starter",
    limitationRuleId: "rule-corporate-v1",
    limitationRuleCode: "LIM_CORPORATE_COMMERCIAL",
    limitationRuleVersion: 1,
    computedLimitationDate: "2027-01-12",
    limitationBasis: "Advocate override applied in synthetic demo fixture.",
    limitationOverrideDate: "2027-01-12",
    limitationOverrideReason: "Synthetic advocate override for testing critical deadline badge.",
    limitationOverrideBy: "demo-partner-1",
    limitationOverrideAt: "2026-12-15T10:00:00.000Z",
    priority: "critical",
    priorityDriver: "advocate_override",
    needsManualReview: false,
    status: "filed",
    assignedTo: "demo-partner-1",
    conflictStatus: "cleared",
    legalHold: true,
    parties: [
      {
        id: "p-demo-103-c",
        matterId: "00000000-0000-4000-8000-000000000103",
        role: "client",
        fullName: "Test Holdings Ltd",
        normalizedName: "test holdings",
      },
      {
        id: "p-demo-103-o",
        matterId: "00000000-0000-4000-8000-000000000103",
        role: "opposing",
        fullName: "Placeholder Ventures Ltd",
        normalizedName: "placeholder ventures",
      },
    ],
    timelineEvents: [
      {
        id: "te-demo-103-1",
        matterId: "00000000-0000-4000-8000-000000000103",
        eventType: "next_hearing",
        eventDate: "2027-01-12",
        isDateUncertain: false,
        description: "Synthetic next hearing date",
        createdAt: "2026-12-15T10:00:00.000Z",
      },
    ],
    documents: [],
    createdAt: "2026-11-20T09:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
  },
];

export const SYNTHETIC_DEMO_BOOKINGS: BookingRecord[] = [];

export const SYNTHETIC_DEMO_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud-demo-1",
    actorId: "demo-partner-1",
    actorRole: "partner",
    action: "override",
    resourceType: "matter",
    resourceId: "CV-2026-DEMO03",
    metadata: { synthetic: true, field: "limitation_override_date" },
    createdAt: "2026-12-15T10:00:00.000Z",
  },
];