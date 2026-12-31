import { describe, expect, it } from "vitest";
import { generateAvailabilitySchedule, isValidConsultationSlot, slotsOverlap } from "@/lib/scheduler";
import { formatPaiseToINR } from "@/lib/types";

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("scheduler", () => {
  it("prevents overlapping bookings and marks booked slots unavailable", () => {
    const startUtc = "2027-01-04T04:30:00.000Z"; // 10:00 IST Monday
    const endUtc = "2027-01-04T05:00:00.000Z";
    expect(slotsOverlap(startUtc, endUtc, startUtc, endUtc)).toBe(true);
    expect(slotsOverlap(startUtc, endUtc, endUtc, "2027-01-04T05:30:00.000Z")).toBe(false);

    const schedule = generateAvailabilitySchedule({
      daysAhead: 7,
      existingBookings: [{ slotStartUtc: startUtc, slotEndUtc: endUtc, status: "pending_conflict" }],
      now: new Date("2027-01-03T00:00:00.000Z"),
    });
    const monday = schedule.find((d) => d.date === "2027-01-04");
    const slot = monday?.slots.find((s) => s.startUtc === startUtc);
    expect(slot?.available).toBe(false);
    expect(slot?.reason).toBe("booked");
  });

  it("blocks slots on approved court holidays", () => {
    const schedule = generateAvailabilitySchedule({
      daysAhead: 7,
      existingBookings: [],
      holidays: [
        {
          id: "hol-1",
          courtName: "Test Court",
          holidayDate: "2027-01-04",
          label: "Approved Test Holiday",
          reviewStatus: "APPROVED",
        },
      ],
      now: new Date("2027-01-03T00:00:00.000Z"),
    });
    const monday = schedule.find((d) => d.date === "2027-01-04");
    expect(monday?.slots.every((s) => !s.available && s.reason === "holiday")).toBe(true);
  });

  it("validates consultation slot duration, hours, holidays, and horizon to prevent slot-lock DoS", () => {
    const now = new Date("2027-01-03T00:00:00.000Z");
    const holidays = [
      {
        id: "hol-1",
        courtName: "Test Court",
        holidayDate: "2027-01-05",
        label: "Approved Test Holiday",
        reviewStatus: "APPROVED" as const,
      },
    ];

    // Valid Monday 10:00-10:30 IST
    expect(
      isValidConsultationSlot("2027-01-04T04:30:00.000Z", "2027-01-04T05:00:00.000Z", holidays, now).valid
    ).toBe(true);

    // Multi-year slot-lock DoS attempt
    expect(
      isValidConsultationSlot("2027-01-04T04:30:00.000Z", "2099-01-04T05:00:00.000Z", holidays, now).valid
    ).toBe(false);

    // Lunch break 13:00 IST
    expect(
      isValidConsultationSlot("2027-01-04T07:30:00.000Z", "2027-01-04T08:00:00.000Z", holidays, now).valid
    ).toBe(false);

    // Weekend (Sunday 2027-01-10)
    expect(
      isValidConsultationSlot("2027-01-10T04:30:00.000Z", "2027-01-10T05:00:00.000Z", holidays, now).valid
    ).toBe(false);

    // Approved holiday (Tuesday 2027-01-05)
    expect(
      isValidConsultationSlot("2027-01-05T04:30:00.000Z", "2027-01-05T05:00:00.000Z", holidays, now).valid
    ).toBe(false);

    // Beyond 60-day booking horizon
    expect(
      isValidConsultationSlot("2027-06-01T04:30:00.000Z", "2027-06-01T05:00:00.000Z", holidays, now).valid
    ).toBe(false);

    // In the past
    expect(
      isValidConsultationSlot("2027-01-01T04:30:00.000Z", "2027-01-01T05:00:00.000Z", holidays, now).valid
    ).toBe(false);
  });

  it("formats integer paise to INR cleanly", () => {
    expect(formatPaiseToINR(45_000_000)).toContain("4,50,000");
    expect(formatPaiseToINR(10050)).toContain("100.5");
  });
});

describe("WCAG 2.2 AA contrast verification", () => {
  it("passes >= 4.5:1 for stone text on ink, surface, and elevated surfaces", () => {
    expect(contrastRatio("#8E8E93", "#080808")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#8E8E93", "#121212")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#98989D", "#080808")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#98989D", "#121212")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#98989D", "#181818")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#F5F5F7", "#121212")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#080808", "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });
});
