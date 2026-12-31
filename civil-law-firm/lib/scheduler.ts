import type { BookingRecord, CourtHoliday } from "./types";

export interface TimeSlot {
  id: string;
  startUtc: string;
  endUtc: string;
  available: boolean;
  reason?: "booked" | "holiday" | "past";
}

export interface DaySchedule {
  date: string; // YYYY-MM-DD in IST
  slots: TimeSlot[];
}

// Consultation hours defined in IST (UTC+05:30): 10:00 to 17:00 IST, 30-minute intervals
const IST_HOURS = [
  "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30",
];

function istToUtcIso(isoDate: string, hhmm: string): string {
  // IST is UTC+05:30 with no daylight saving time
  return new Date(`${isoDate}T${hhmm}:00+05:30`).toISOString();
}

export function generateAvailabilitySchedule(options: {
  daysAhead?: number;
  existingBookings: Pick<BookingRecord, "slotStartUtc" | "slotEndUtc" | "status">[];
  holidays?: CourtHoliday[];
  now?: Date;
}): DaySchedule[] {
  const daysAhead = options.daysAhead ?? 14;
  const now = options.now ?? new Date();
  const approvedHolidays = new Set(
    (options.holidays ?? [])
      .filter((h) => h.reviewStatus === "APPROVED")
      .map((h) => h.holidayDate)
  );

  const activeBookings = options.existingBookings.filter(
    (b) => b.status === "pending_conflict" || b.status === "confirmed" || b.status === "rescheduled"
  );

  const days: DaySchedule[] = [];
  for (let i = 1; i <= daysAhead; i++) {
    const dt = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    // Compute date string in Asia/Kolkata
    const isoDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(dt);

    const dayOfWeek = new Date(`${isoDate}T12:00:00Z`).getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    const isHoliday = approvedHolidays.has(isoDate);

    const slots: TimeSlot[] = IST_HOURS.map((hhmm) => {
      const startUtc = istToUtcIso(isoDate, hhmm);
      const startMs = Date.parse(startUtc);
      const endMs = startMs + 30 * 60 * 1000;
      const endUtc = new Date(endMs).toISOString();

      if (isHoliday) {
        return { id: startUtc, startUtc, endUtc, available: false, reason: "holiday" };
      }
      if (startMs <= now.getTime()) {
        return { id: startUtc, startUtc, endUtc, available: false, reason: "past" };
      }
      const overlaps = activeBookings.some((b) => {
        const bStart = Date.parse(b.slotStartUtc);
        const bEnd = Date.parse(b.slotEndUtc);
        return startMs < bEnd && endMs > bStart;
      });
      return {
        id: startUtc,
        startUtc,
        endUtc,
        available: !overlaps,
        ...(overlaps ? { reason: "booked" as const } : {}),
      };
    });

    days.push({ date: isoDate, slots });
  }

  return days;
}

export function formatSlotInTimezone(isoUtc: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoUtc));
  } catch {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoUtc));
  }
}

export function formatDateTimeInTimezone(isoUtc: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone,
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    }).format(new Date(isoUtc));
  } catch {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    }).format(new Date(isoUtc));
  }
}

export function formatDayLabel(isoDate: string): { weekday: string; day: string; month: string } {
  const date = new Date(`${isoDate}T12:00:00+05:30`);
  return {
    weekday: date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }),
    day: date.toLocaleDateString("en-IN", { day: "2-digit", timeZone: "Asia/Kolkata" }),
    month: date.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" }),
  };
}

export const SLOT_DURATION_MINUTES = 30;
export const MAX_BOOKING_DAYS_AHEAD = 60;

/**
 * Validates that a requested booking interval matches an actual 30-minute consultation
 * slot during IST business hours (Mon–Fri, excluding approved court holidays) and falls
 * within the allowed future booking window. Prevents arbitrary multi-year slot-lock DoS.
 */
export function isValidConsultationSlot(
  slotStartUtc: string,
  slotEndUtc: string,
  holidays: CourtHoliday[] = [],
  now: Date = new Date()
): { valid: boolean; reason?: string } {
  const startMs = Date.parse(slotStartUtc);
  const endMs = Date.parse(slotEndUtc);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return { valid: false, reason: "Invalid slot time range." };
  }
  if (endMs - startMs !== SLOT_DURATION_MINUTES * 60 * 1000) {
    return { valid: false, reason: "Consultation slots must be exactly 30 minutes." };
  }
  if (startMs <= now.getTime()) {
    return { valid: false, reason: "Cannot book a consultation slot in the past." };
  }
  const maxMs = now.getTime() + (MAX_BOOKING_DAYS_AHEAD + 1) * 24 * 60 * 60 * 1000;
  if (startMs > maxMs) {
    return {
      valid: false,
      reason: `Consultation slots can only be booked up to ${MAX_BOOKING_DAYS_AHEAD} days ahead.`,
    };
  }

  const startDate = new Date(startMs);
  const isoDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(startDate);
  const dayOfWeek = new Date(`${isoDate}T12:00:00Z`).getUTCDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return { valid: false, reason: "Consultations are only available Monday through Friday." };
  }

  const hhmm = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(startDate);
  if (startDate.getUTCSeconds() !== 0 || startDate.getUTCMilliseconds() !== 0 || !IST_HOURS.includes(hhmm)) {
    return { valid: false, reason: "Selected time is outside available consultation hours." };
  }

  const isHoliday = holidays.some(
    (h) => h.reviewStatus === "APPROVED" && h.holidayDate === isoDate
  );
  if (isHoliday) {
    return { valid: false, reason: "Selected date is a court holiday." };
  }

  return { valid: true };
}

export function slotsOverlap(
  aStartUtc: string,
  aEndUtc: string,
  bStartUtc: string,
  bEndUtc: string
): boolean {
  return Date.parse(aStartUtc) < Date.parse(bEndUtc) && Date.parse(aEndUtc) > Date.parse(bStartUtc);
}