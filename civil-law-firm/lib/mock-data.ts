import type { CivilCaseIntake, CaseCategory } from "./types";

export interface FilingRecord {
  id: string;
  clientName: string;
  organization?: string;
  caseCategory: CaseCategory;
  opposingParty: string;
  conflictFlag: boolean;
  incidentDate: string;
  statuteLimitYears: number;
  estimatedAmount: number;
  courtDate?: string; // ISO date, optional — overrides statute-based urgency if sooner
  submittedAt: string;
  status: "intake" | "under-review" | "assigned" | "filed";
}

export const MOCK_FILINGS: FilingRecord[] = [
  {
    id: "CV-1001",
    clientName: "Elena Marchetti",
    organization: "Marchetti Design Group",
    caseCategory: "contractual",
    opposingParty: "Northbridge Supply Co.",
    conflictFlag: false,
    incidentDate: "2024-09-12",
    statuteLimitYears: 2,
    estimatedAmount: 340000,
    courtDate: "2026-08-02",
    submittedAt: "2026-06-01",
    status: "under-review",
  },
  {
    id: "CV-1002",
    clientName: "Devon Okafor",
    caseCategory: "tort",
    opposingParty: "Ridgeline Logistics",
    conflictFlag: false,
    incidentDate: "2023-02-20",
    statuteLimitYears: 3,
    estimatedAmount: 890000,
    submittedAt: "2026-05-14",
    status: "assigned",
  },
  {
    id: "CV-1003",
    clientName: "Priya Nandakumar",
    organization: "Nandakumar Realty Trust",
    caseCategory: "property",
    opposingParty: "Coastal Title & Escrow",
    conflictFlag: true,
    incidentDate: "2025-01-05",
    statuteLimitYears: 4,
    estimatedAmount: 120000,
    submittedAt: "2026-07-01",
    status: "intake",
  },
  {
    id: "CV-1004",
    clientName: "Marcus Webb",
    organization: "Webb &Iron Manufacturing",
    caseCategory: "corporate",
    opposingParty: "Sentinel Partners LLC",
    conflictFlag: false,
    incidentDate: "2024-11-30",
    statuteLimitYears: 2,
    estimatedAmount: 2150000,
    courtDate: "2026-07-25",
    submittedAt: "2026-04-22",
    status: "filed",
  },
  {
    id: "CV-1005",
    clientName: "Sofia Reyes",
    caseCategory: "contractual",
    opposingParty: "Bramwell Consulting",
    conflictFlag: false,
    incidentDate: "2022-06-18",
    statuteLimitYears: 4,
    estimatedAmount: 75000,
    submittedAt: "2026-03-09",
    status: "under-review",
  },
  {
    id: "CV-1006",
    clientName: "Thomas Lindqvist",
    organization: "Lindqvist Holdings",
    caseCategory: "tort",
    opposingParty: "Apex Construction Group",
    conflictFlag: false,
    incidentDate: "2025-05-10",
    statuteLimitYears: 2,
    estimatedAmount: 610000,
    submittedAt: "2026-07-10",
    status: "intake",
  },
];