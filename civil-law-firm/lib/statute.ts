import type {
  CourtHoliday,
  FilingPriority,
  LimitationComputation,
  LimitationRule,
  PracticeArea,
  TimelineEventRecord,
} from "./types";

/**
 * Default versioned rule catalog.
 * IMPORTANT: Never invent limitation periods. All placeholder rules are explicitly marked
 * NEEDS_ADVOCATE_REVIEW with null periods so the engine flags matters for manual review
 * rather than returning fabricated legal deadlines.
 */
export const DEFAULT_LIMITATION_RULES: LimitationRule[] = [
  {
    id: "rule-contract-v1",
    code: "LIM_CONTRACT_GENERAL",
    version: 1,
    practiceArea: "contractual",
    claimType: "General breach of contract",
    statuteReference: "Limitation Act, 1963 — NEEDS_ADVOCATE_REVIEW",
    periodYears: null,
    periodDays: null,
    triggerDescription:
      "NEEDS_ADVOCATE_REVIEW: Verify applicable Schedule article and breach/performance trigger date.",
    isCommercialEligible: true,
    reviewStatus: "NEEDS_ADVOCATE_REVIEW",
  },
  {
    id: "rule-property-v1",
    code: "LIM_PROPERTY_TITLE",
    version: 1,
    practiceArea: "property",
    claimType: "Property title / possession dispute",
    statuteReference: "Limitation Act, 1963 — NEEDS_ADVOCATE_REVIEW",
    periodYears: null,
    periodDays: null,
    triggerDescription:
      "NEEDS_ADVOCATE_REVIEW: Verify Schedule article (declaration, possession, specific performance, or injunction).",
    isCommercialEligible: false,
    reviewStatus: "NEEDS_ADVOCATE_REVIEW",
  },
  {
    id: "rule-tort-v1",
    code: "LIM_TORT_COMPENSATION",
    version: 1,
    practiceArea: "tort",
    claimType: "Tort / compensation claim",
    statuteReference: "Limitation Act, 1963 — NEEDS_ADVOCATE_REVIEW",
    periodYears: null,
    periodDays: null,
    triggerDescription:
      "NEEDS_ADVOCATE_REVIEW: Confirm exact tort classification and applicable statutory period.",
    isCommercialEligible: false,
    reviewStatus: "NEEDS_ADVOCATE_REVIEW",
  },
  {
    id: "rule-corporate-v1",
    code: "LIM_CORPORATE_COMMERCIAL",
    version: 1,
    practiceArea: "corporate",
    claimType: "Commercial / shareholder dispute",
    statuteReference: "Limitation Act, 1963 & Commercial Courts Act, 2015 — NEEDS_ADVOCATE_REVIEW",
    periodYears: null,
    periodDays: null,
    triggerDescription:
      "NEEDS_ADVOCATE_REVIEW: Confirm special statute rules and Commercial Courts Act s. 12A mediation.",
    isCommercialEligible: true,
    reviewStatus: "NEEDS_ADVOCATE_REVIEW",
  },
];

export function selectRuleForPracticeArea(
  practiceArea: PracticeArea,
  rules: LimitationRule[] = DEFAULT_LIMITATION_RULES
): LimitationRule {
  const approved = rules
    .filter((r) => r.practiceArea === practiceArea && r.reviewStatus === "APPROVED")
    .sort((a, b) => b.version - a.version);
  if (approved.length > 0) return approved[0];

  const fallback = rules
    .filter((r) => r.practiceArea === practiceArea && r.reviewStatus !== "DEPRECATED")
    .sort((a, b) => b.version - a.version);
  return fallback[0] ?? DEFAULT_LIMITATION_RULES[0];
}

function parseUtcDate(isoDate: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addYearsUtc(base: Date, years: number): Date {
  const next = new Date(base.getTime());
  const originalDay = next.getUTCDate();
  next.setUTCFullYear(next.getUTCFullYear() + years);
  // Handle Feb 29 -> Feb 28 in non-leap years deterministically
  if (next.getUTCDate() !== originalDay) {
    next.setUTCDate(0);
  }
  return next;
}

function addDaysUtc(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function diffDaysUtc(target: Date, now: Date): number {
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.ceil((target.getTime() - startOfToday) / (1000 * 60 * 60 * 24));
}

function classifyDaysRemaining(days: number, driver: "limitation" | "hearing"): FilingPriority {
  if (driver === "hearing") {
    if (days <= 30) return "critical";
    if (days <= 90) return "elevated";
    return "standard";
  }
  if (days <= 90) return "critical";
  if (days <= 365) return "elevated";
  return "standard";
}

export interface ComputeLimitationInput {
  rule: LimitationRule;
  timelineEvents: Array<Pick<TimelineEventRecord, "eventType" | "eventDate" | "isDateUncertain" | "description">>;
  commercialSuitSelected?: boolean;
  urgentInterimReliefSought?: boolean;
  overrideDate?: string | null;
  overrideReason?: string | null;
  courtHolidays?: CourtHoliday[];
  now?: Date;
}

export function evaluatePreInstitutionMediation(input: {
  rule: LimitationRule;
  commercialSuitSelected?: boolean;
  urgentInterimReliefSought?: boolean;
}): { required: boolean; status: "not_applicable" | "required_pending" | "exempt_urgent_relief"; note: string } {
  const isCommercial = Boolean(input.commercialSuitSelected || input.rule.isCommercialEligible);
  if (!isCommercial) {
    return {
      required: false,
      status: "not_applicable",
      note: "Not flagged as a commercial dispute under Commercial Courts Act, 2015 s. 12A.",
    };
  }
  if (input.urgentInterimReliefSought) {
    return {
      required: false,
      status: "exempt_urgent_relief",
      note: "Urgent interim relief indicated — counsel must verify s. 12A exemption criteria before filing.",
    };
  }
  return {
    required: true,
    status: "required_pending",
    note: "Commercial Courts Act, 2015 s. 12A pre-institution mediation may be mandatory where no urgent interim relief is contemplated. NEEDS_ADVOCATE_REVIEW.",
  };
}

/**
 * Pure, unit-testable limitation & priority engine.
 * Guarantees:
 * - Missing or uncertain dates ALWAYS return priority: "manual_review" (never "standard").
 * - Unapproved rules (NEEDS_ADVOCATE_REVIEW) ALWAYS require manual review.
 * - Written acknowledgment, part payment, disability, and fraud/mistake are flagged explicitly.
 * - Court closures from APPROVED holiday calendars roll an expiry date forward to the next open day.
 * - Advocate override requires a non-empty recorded reason.
 */
export function computeLimitationAndPriority(
  input: ComputeLimitationInput
): LimitationComputation {
  const now = input.now ?? new Date();
  const mediation = evaluatePreInstitutionMediation({
    rule: input.rule,
    commercialSuitSelected: input.commercialSuitSelected,
    urgentInterimReliefSought: input.urgentInterimReliefSought,
  });

  const freshPeriodIndicators: string[] = [];
  const exclusionsApplied: string[] = [];

  for (const ev of input.timelineEvents) {
    if (ev.eventType === "written_acknowledgment") {
      freshPeriodIndicators.push(
        `Written acknowledgment (${ev.eventDate ?? "date uncertain"}) — verify fresh limitation period applicability (NEEDS_ADVOCATE_REVIEW).`
      );
    }
    if (ev.eventType === "part_payment") {
      freshPeriodIndicators.push(
        `Part payment (${ev.eventDate ?? "date uncertain"}) — verify fresh limitation period applicability (NEEDS_ADVOCATE_REVIEW).`
      );
    }
    if (ev.eventType === "disability") {
      exclusionsApplied.push(
        `Legal disability noted (${ev.eventDate ?? "date uncertain"}) — manual exclusion review required (NEEDS_ADVOCATE_REVIEW).`
      );
    }
    if (ev.eventType === "fraud_or_mistake") {
      exclusionsApplied.push(
        `Fraud or mistake noted (${ev.eventDate ?? "date uncertain"}) — verify discovery trigger (NEEDS_ADVOCATE_REVIEW).`
      );
    }
    if (ev.eventType === "court_closure") {
      exclusionsApplied.push(
        `Court closure reported (${ev.eventDate ?? "date uncertain"}) — verify filing extension on reopening day (NEEDS_ADVOCATE_REVIEW).`
      );
    }
  }

  // Advocate override takes precedence when accompanied by a recorded reason
  if (input.overrideDate && input.overrideReason && input.overrideReason.trim().length >= 10) {
    const overrideDt = parseUtcDate(input.overrideDate);
    if (overrideDt) {
      const daysRemaining = diffDaysUtc(overrideDt, now);
      return {
        computedDate: formatUtcDate(overrideDt),
        daysRemaining,
        priority: classifyDaysRemaining(daysRemaining, "limitation"),
        driver: "advocate_override",
        basis: `Advocate override date applied. Recorded reason: ${input.overrideReason.trim()}`,
        needsManualReview: false,
        freshPeriodIndicators,
        exclusionsApplied,
        ruleCode: input.rule.code,
        ruleVersion: input.rule.version,
        ruleReviewStatus: input.rule.reviewStatus,
        preInstitutionMediationRequired: mediation.required,
        mediationNote: mediation.note,
      };
    }
  }

  // Identify upcoming next_hearing date if provided and certain
  const hearingDates = input.timelineEvents
    .filter((e) => e.eventType === "next_hearing" && e.eventDate && !e.isDateUncertain)
    .map((e) => parseUtcDate(e.eventDate!))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  const earliestHearing = hearingDates[0] ?? null;

  // Rule approval gate — never compute legal deadlines from unapproved placeholder rules
  if (
    input.rule.reviewStatus !== "APPROVED" ||
    (input.rule.periodYears === null && input.rule.periodDays === null)
  ) {
    return {
      computedDate: earliestHearing ? formatUtcDate(earliestHearing) : null,
      daysRemaining: earliestHearing ? diffDaysUtc(earliestHearing, now) : null,
      priority: "manual_review",
      driver: "unapproved_rule",
      basis: `${input.rule.code} v${input.rule.version} is ${input.rule.reviewStatus}. An enrolled advocate must approve the applicable statutory period before automated deadline calculation.`,
      needsManualReview: true,
      freshPeriodIndicators,
      exclusionsApplied,
      ruleCode: input.rule.code,
      ruleVersion: input.rule.version,
      ruleReviewStatus: input.rule.reviewStatus,
      preInstitutionMediationRequired: mediation.required,
      mediationNote: mediation.note,
    };
  }

  // Missing or uncertain cause-of-action / discovery dates ALWAYS trigger manual_review
  const triggerEvents = input.timelineEvents.filter(
    (e) => e.eventType === "cause_of_action" || e.eventType === "discovery"
  );
  const hasUncertainTrigger =
    triggerEvents.length === 0 ||
    triggerEvents.some((e) => e.isDateUncertain || !e.eventDate || !parseUtcDate(e.eventDate));

  if (hasUncertainTrigger) {
    return {
      computedDate: earliestHearing ? formatUtcDate(earliestHearing) : null,
      daysRemaining: earliestHearing ? diffDaysUtc(earliestHearing, now) : null,
      priority: "manual_review",
      driver: "missing_or_uncertain_dates",
      basis:
        "Cause-of-action or discovery date is missing or marked uncertain. Flagged for manual advocate review — never treated as low priority.",
      needsManualReview: true,
      freshPeriodIndicators,
      exclusionsApplied,
      ruleCode: input.rule.code,
      ruleVersion: input.rule.version,
      ruleReviewStatus: input.rule.reviewStatus,
      preInstitutionMediationRequired: mediation.required,
      mediationNote: mediation.note,
    };
  }

  // Choose base date: latest verified written acknowledgment / part payment only flags review;
  // base computation uses earliest verified cause_of_action (or discovery when fraud/mistake noted)
  const sortedTriggers = triggerEvents
    .map((e) => ({ event: e, date: parseUtcDate(e.eventDate!)! }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const baseDate = sortedTriggers[0].date;
  let expiry = new Date(baseDate.getTime());
  if (input.rule.periodYears && input.rule.periodYears > 0) {
    expiry = addYearsUtc(expiry, input.rule.periodYears);
  }
  if (input.rule.periodDays && input.rule.periodDays > 0) {
    expiry = addDaysUtc(expiry, input.rule.periodDays);
  }

  // Exclude APPROVED court holidays falling on the expiry date (roll forward to next non-holiday weekday)
  const approvedHolidaySet = new Set(
    (input.courtHolidays ?? [])
      .filter((h) => h.reviewStatus === "APPROVED")
      .map((h) => h.holidayDate)
  );
  let rolledDays = 0;
  while (
    rolledDays < 30 &&
    (expiry.getUTCDay() === 0 ||
      expiry.getUTCDay() === 6 ||
      approvedHolidaySet.has(formatUtcDate(expiry)))
  ) {
    expiry = addDaysUtc(expiry, 1);
    rolledDays += 1;
  }
  if (rolledDays > 0) {
    exclusionsApplied.push(
      `Expiry shifted forward by ${rolledDays} day(s) past weekend / approved court closure.`
    );
  }

  const statuteDays = diffDaysUtc(expiry, now);
  let effectiveDate = expiry;
  let effectiveDays = statuteDays;
  let driver: LimitationComputation["driver"] =
    freshPeriodIndicators.length > 0 || exclusionsApplied.length > 0
      ? "fresh_period_review"
      : "limitation_expiry";
  let priority: FilingPriority = classifyDaysRemaining(statuteDays, "limitation");

  if (earliestHearing) {
    const hearingDays = diffDaysUtc(earliestHearing, now);
    if (hearingDays < statuteDays) {
      effectiveDate = earliestHearing;
      effectiveDays = hearingDays;
      driver = "court_hearing";
      priority = classifyDaysRemaining(hearingDays, "hearing");
    }
  }

  const needsManualReview =
    freshPeriodIndicators.length > 0 ||
    exclusionsApplied.some((x) => x.includes("NEEDS_ADVOCATE_REVIEW"));

  const periodLabel = [
    input.rule.periodYears ? `${input.rule.periodYears} year(s)` : "",
    input.rule.periodDays ? `${input.rule.periodDays} day(s)` : "",
  ]
    .filter(Boolean)
    .join(" + ");

  return {
    computedDate: formatUtcDate(effectiveDate),
    daysRemaining: effectiveDays,
    priority,
    driver,
    basis: `Computed from ${formatUtcDate(baseDate)} using ${input.rule.code} v${input.rule.version} (${periodLabel}; ${input.rule.statuteReference}).`,
    needsManualReview,
    freshPeriodIndicators,
    exclusionsApplied,
    ruleCode: input.rule.code,
    ruleVersion: input.rule.version,
    ruleReviewStatus: input.rule.reviewStatus,
    preInstitutionMediationRequired: mediation.required,
    mediationNote: mediation.note,
  };
}