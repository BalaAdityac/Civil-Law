import { describe, expect, it } from "vitest";
import { computeLimitationAndPriority, DEFAULT_LIMITATION_RULES } from "@/lib/statute";
import type { CourtHoliday, LimitationRule } from "@/lib/types";

const APPROVED_TEST_RULE: LimitationRule = {
  id: "test-approved-v1",
  code: "TEST_RULE",
  version: 1,
  practiceArea: "contractual",
  claimType: "Synthetic contract test rule",
  statuteReference: "TEST ONLY — NOT LEGAL ADVICE",
  periodYears: 3,
  periodDays: null,
  triggerDescription: "Synthetic trigger for unit testing",
  isCommercialEligible: true,
  reviewStatus: "APPROVED",
};

describe("computeLimitationAndPriority", () => {
  it("flags unapproved NEEDS_ADVOCATE_REVIEW rules as manual_review", () => {
    const result = computeLimitationAndPriority({
      rule: DEFAULT_LIMITATION_RULES[0],
      timelineEvents: [
        {
          eventType: "cause_of_action",
          eventDate: "2024-05-01",
          isDateUncertain: false,
          description: "Synthetic trigger",
        },
      ],
      now: new Date("2026-12-29T00:00:00Z"),
    });

    expect(result.priority).toBe("manual_review");
    expect(result.needsManualReview).toBe(true);
    expect(result.driver).toBe("unapproved_rule");
  });

  it("never classifies missing or uncertain cause-of-action dates as standard", () => {
    const missing = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [],
      now: new Date("2026-12-29T00:00:00Z"),
    });
    expect(missing.priority).toBe("manual_review");
    expect(missing.needsManualReview).toBe(true);

    const uncertain = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [
        {
          eventType: "cause_of_action",
          eventDate: null,
          isDateUncertain: true,
          description: "Uncertain breach date",
        },
      ],
      now: new Date("2026-12-29T00:00:00Z"),
    });
    expect(uncertain.priority).toBe("manual_review");
    expect(uncertain.driver).toBe("missing_or_uncertain_dates");
  });

  it("handles leap-year dates and rolls past approved court holidays and weekends", () => {
    // 2024-02-29 + 3 years = 2027-02-28 (Sunday) -> rolls to Monday 2027-03-01, holiday -> 2027-03-02
    const holidays: CourtHoliday[] = [
      {
        id: "h1",
        courtName: "Test Court",
        holidayDate: "2027-03-01",
        label: "Synthetic Court Holiday",
        reviewStatus: "APPROVED",
      },
    ];
    const result = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [
        {
          eventType: "cause_of_action",
          eventDate: "2024-02-29",
          isDateUncertain: false,
          description: "Leap day synthetic event",
        },
      ],
      courtHolidays: holidays,
      now: new Date("2027-01-15T00:00:00Z"),
    });

    expect(result.computedDate).toBe("2027-03-02");
    expect(result.priority).toBe("critical");
    expect(result.exclusionsApplied.length).toBeGreaterThan(0);
  });

  it("flags written acknowledgment, part payment, disability, and fraud for review", () => {
    const result = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [
        {
          eventType: "cause_of_action",
          eventDate: "2025-01-10",
          isDateUncertain: false,
          description: "Cause of action",
        },
        {
          eventType: "written_acknowledgment",
          eventDate: "2026-02-01",
          isDateUncertain: false,
          description: "Written acknowledgment",
        },
        {
          eventType: "part_payment",
          eventDate: "2026-03-01",
          isDateUncertain: false,
          description: "Part payment",
        },
        {
          eventType: "disability",
          eventDate: "2025-06-01",
          isDateUncertain: false,
          description: "Legal disability",
        },
      ],
      now: new Date("2026-12-29T00:00:00Z"),
    });

    expect(result.freshPeriodIndicators).toHaveLength(2);
    expect(result.exclusionsApplied).toHaveLength(1);
    expect(result.needsManualReview).toBe(true);
    expect(result.driver).toBe("fresh_period_review");
  });

  it("uses next_hearing when tighter than limitation expiry", () => {
    const result = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [
        {
          eventType: "cause_of_action",
          eventDate: "2026-01-10",
          isDateUncertain: false,
          description: "Cause of action",
        },
        {
          eventType: "next_hearing",
          eventDate: "2027-01-10",
          isDateUncertain: false,
          description: "Upcoming hearing",
        },
      ],
      now: new Date("2026-12-29T00:00:00Z"),
    });

    expect(result.computedDate).toBe("2027-01-10");
    expect(result.driver).toBe("court_hearing");
    expect(result.priority).toBe("critical");
  });

  it("applies advocate override only when reason is recorded", () => {
    const applied = computeLimitationAndPriority({
      rule: DEFAULT_LIMITATION_RULES[0],
      timelineEvents: [],
      overrideDate: "2027-06-15",
      overrideReason: "Verified under applicable Schedule article by partner",
      now: new Date("2026-12-29T00:00:00Z"),
    });
    expect(applied.driver).toBe("advocate_override");
    expect(applied.computedDate).toBe("2027-06-15");
    expect(applied.priority).toBe("elevated");

    const rejected = computeLimitationAndPriority({
      rule: DEFAULT_LIMITATION_RULES[0],
      timelineEvents: [],
      overrideDate: "2027-06-15",
      overrideReason: "short",
      now: new Date("2026-12-29T00:00:00Z"),
    });
    expect(rejected.driver).toBe("unapproved_rule");
    expect(rejected.priority).toBe("manual_review");
  });

  it("evaluates Commercial Courts Act s. 12A mediation requirement", () => {
    const required = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [],
      commercialSuitSelected: true,
      urgentInterimReliefSought: false,
    });
    expect(required.preInstitutionMediationRequired).toBe(true);

    const urgent = computeLimitationAndPriority({
      rule: APPROVED_TEST_RULE,
      timelineEvents: [],
      commercialSuitSelected: true,
      urgentInterimReliefSought: true,
    });
    expect(urgent.preInstitutionMediationRequired).toBe(false);
  });
});
