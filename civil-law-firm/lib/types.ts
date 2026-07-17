export type CaseCategory =
  | "contractual"
  | "property"
  | "tort"
  | "corporate";

export type FilingPriority = "critical" | "elevated" | "standard";

export interface PartyDetails {
  fullName: string;
  organization?: string;
  email: string;
  phone: string;
  caseCategory: CaseCategory | "";
}

export interface ConflictCheckResult {
  opposingPartyName: string;
  opposingOrganization?: string;
  relatedCaseNumber?: string;
  hasPriorRelationship: boolean;
  disclosureNotes?: string;
}

export interface DisputeTimelineEntry {
  id: string;
  date: string;
  description: string;
}

export interface DamagesEstimation {
  estimatedAmount: number;
  currency: "USD";
  damagesType:
    | "economic"
    | "non-economic"
    | "punitive"
    | "property"
    | "unspecified";
  incidentDate: string;
  statuteLimitYears: number;
}

export interface CivilCaseIntake {
  party: PartyDetails;
  conflictCheck: ConflictCheckResult;
  timeline: DisputeTimelineEntry[];
  damages: DamagesEstimation;
}