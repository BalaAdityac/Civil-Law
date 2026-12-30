export type FirmRole = "partner" | "associate" | "clerk";

export type PracticeArea = "contractual" | "property" | "tort" | "corporate";

export type MatterStatus =
  | "intake"
  | "conflict_review"
  | "under_review"
  | "assigned"
  | "mediation_pending"
  | "filed"
  | "closed";

export type FilingPriority = "manual_review" | "critical" | "elevated" | "standard";

export type ConflictStatus = "pending" | "potential_match" | "cleared" | "blocked";

export type PartyRole = "client" | "opposing" | "director" | "related_entity" | "alias";

export type TimelineEventType =
  | "cause_of_action"
  | "discovery"
  | "written_acknowledgment"
  | "part_payment"
  | "notice_sent"
  | "next_hearing"
  | "court_closure"
  | "disability"
  | "fraud_or_mistake"
  | "other";

export type MediationStatus =
  | "not_applicable"
  | "required_pending"
  | "in_progress"
  | "non_starter"
  | "settled"
  | "exempt_urgent_relief";

export type ReviewStatus = "NEEDS_ADVOCATE_REVIEW" | "APPROVED" | "DEPRECATED";

export type BookingStatus =
  | "pending_conflict"
  | "confirmed"
  | "rescheduled"
  | "cancelled"
  | "completed";

export type ScanStatus = "pending" | "clean" | "quarantined" | "error";

export type ConsentPurpose =
  | "intake_processing"
  | "conflict_screening"
  | "consultation_scheduling"
  | "document_storage";

export type GrievanceType = "access" | "correction" | "erasure" | "grievance";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: FirmRole;
  mfaVerified: boolean;
  isDemo?: boolean;
}

export interface LimitationRule {
  id: string;
  code: string;
  version: number;
  practiceArea: PracticeArea;
  claimType: string;
  statuteReference: string;
  periodYears: number | null;
  periodDays: number | null;
  triggerDescription: string;
  isCommercialEligible: boolean;
  reviewStatus: ReviewStatus;
  approvedBy?: string | null;
  approvedAt?: string | null;
}

export interface CourtHoliday {
  id: string;
  courtName: string;
  holidayDate: string; // YYYY-MM-DD
  label: string;
  reviewStatus: ReviewStatus;
}

export interface PartyRecord {
  id: string;
  matterId: string;
  role: PartyRole;
  fullName: string;
  normalizedName: string;
  organization?: string | null;
  notes?: string | null;
}

export interface ConflictMatch {
  matchedPartyId: string;
  matchedMatterRef: string;
  matchedRole: PartyRole;
  matchedName: string;
  inputName: string;
  similarityScore: number; // 0..1
  matchReason: "exact" | "normalized_exact" | "fuzzy" | "director_or_alias";
}

export interface ConflictCheckRecord {
  id: string;
  matterId: string;
  status: ConflictStatus;
  riskScore: "low" | "medium" | "high";
  matches: ConflictMatch[];
  manualDecisionBy?: string | null;
  manualDecisionNotes?: string | null;
  manualDecisionAt?: string | null;
  createdAt: string;
}

export interface TimelineEventRecord {
  id: string;
  matterId: string;
  eventType: TimelineEventType;
  eventDate: string | null; // YYYY-MM-DD or null if unknown
  isDateUncertain: boolean;
  description: string;
  createdAt: string;
}

export interface DamagesBreakdownPaise {
  principalPaise: number;
  interestPaise: number;
  consequentialLossPaise: number;
  costsPaise: number;
}

export interface DocumentMetadataRecord {
  id: string;
  matterId: string;
  storagePath: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: ScanStatus;
  createdAt: string;
}

export interface LimitationComputation {
  computedDate: string | null; // YYYY-MM-DD
  daysRemaining: number | null;
  priority: FilingPriority;
  driver:
    | "limitation_expiry"
    | "court_hearing"
    | "missing_or_uncertain_dates"
    | "unapproved_rule"
    | "advocate_override"
    | "fresh_period_review";
  basis: string;
  needsManualReview: boolean;
  freshPeriodIndicators: string[];
  exclusionsApplied: string[];
  ruleCode: string;
  ruleVersion: number;
  ruleReviewStatus: ReviewStatus;
  preInstitutionMediationRequired: boolean;
  mediationNote: string;
}

export interface MatterRecord {
  id: string;
  referenceNumber: string;
  clientName: string;
  clientOrganization?: string | null;
  clientEmail: string;
  clientPhone: string;
  preferredTimezone: string;
  practiceArea: PracticeArea;
  claimType: string;
  matterSummary: string;
  damages: DamagesBreakdownPaise;
  pecuniaryJurisdictionNote?: string | null;
  territorialJurisdictionNote?: string | null;
  commercialSuitS12aRequired: boolean;
  urgentInterimReliefSought: boolean;
  mediationStatus: MediationStatus;
  limitationRuleId: string | null;
  limitationRuleCode: string;
  limitationRuleVersion: number;
  computedLimitationDate: string | null;
  limitationBasis: string;
  limitationOverrideDate?: string | null;
  limitationOverrideReason?: string | null;
  limitationOverrideBy?: string | null;
  limitationOverrideAt?: string | null;
  priority: FilingPriority;
  priorityDriver: string;
  needsManualReview: boolean;
  status: MatterStatus;
  assignedTo?: string | null;
  internalNotes?: string | null;
  conflictStatus: ConflictStatus;
  legalHold: boolean;
  parties: PartyRecord[];
  conflictCheck?: ConflictCheckRecord;
  timelineEvents: TimelineEventRecord[];
  documents: DocumentMetadataRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
  id: string;
  referenceNumber: string;
  matterId?: string | null;
  matterReference?: string | null;
  advocateId?: string | null;
  clientName: string;
  clientEmail: string;
  clientTimezone: string;
  slotStartUtc: string; // ISO UTC
  slotEndUtc: string; // ISO UTC
  status: BookingStatus;
  conflictCleared: boolean;
  rescheduleCount: number;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: FirmRole;
  action:
    | "view"
    | "create"
    | "update"
    | "export"
    | "override"
    | "conflict_decision"
    | "login"
    | "consent_change"
    | "grievance_action";
  resourceType: string;
  resourceId: string;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface GrievanceRequestRecord {
  id: string;
  referenceNumber: string;
  requestType: GrievanceType;
  requesterEmail: string;
  details: string;
  status: "open" | "in_review" | "fulfilled" | "rejected_legal_hold";
  createdAt: string;
}

export interface ConsentRecord {
  id: string;
  subjectEmailHash: string;
  purpose: ConsentPurpose;
  noticeVersion: string;
  granted: boolean;
  grantedAt: string;
  withdrawnAt?: string | null;
}

export function formatPaiseToINR(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safe / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: safe % 100 === 0 ? 0 : 2,
  }).format(rupees);
}

export function totalDamagesPaise(d: DamagesBreakdownPaise): number {
  return d.principalPaise + d.interestPaise + d.consequentialLossPaise + d.costsPaise;
}