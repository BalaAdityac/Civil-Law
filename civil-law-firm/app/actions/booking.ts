"use server";

import { headers } from "next/headers";
import { bookingCreateSchema } from "@/lib/schemas";
import { createConsultationBooking, listPublicBookingsSnapshot } from "@/lib/store";
import { generateAvailabilitySchedule, type DaySchedule } from "@/lib/scheduler";
import { checkRateLimit, extractClientKey, safeLogEvent, verifyBotToken } from "@/lib/security";

export async function getAvailableScheduleAction(daysAhead = 14): Promise<DaySchedule[]> {
  const safeDays = Math.min(Math.max(daysAhead, 7), 28);
  const { bookings, holidays } = await listPublicBookingsSnapshot();
  return generateAvailabilitySchedule({
    daysAhead: safeDays,
    existingBookings: bookings,
    holidays,
  });
}

export interface BookingActionResult {
  ok: boolean;
  referenceNumber?: string;
  slotStartUtc?: string;
  status?: string;
  error?: string;
}

export async function createBookingAction(rawInput: unknown): Promise<BookingActionResult> {
  const hdrs = await headers();
  const rl = await checkRateLimit(`booking:${extractClientKey(hdrs)}`, 6, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many booking requests. Try again in ${rl.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = bookingCreateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please complete all required booking fields.",
    };
  }

  const botOk = await verifyBotToken(parsed.data.turnstileToken);
  if (!botOk) {
    return { ok: false, error: "Verification check failed. Please retry." };
  }

  try {
    const booking = await createConsultationBooking({
      clientName: parsed.data.clientName,
      clientEmail: parsed.data.clientEmail,
      clientTimezone: parsed.data.clientTimezone,
      matterReference: parsed.data.matterReference || undefined,
      slotStartUtc: parsed.data.slotStartUtc,
      slotEndUtc: parsed.data.slotEndUtc,
    });
    safeLogEvent("booking_created", { route: "createBookingAction", code: booking.status, status: 201 });
    return {
      ok: true,
      referenceNumber: booking.referenceNumber,
      slotStartUtc: booking.slotStartUtc,
      status: booking.status,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not reserve slot.";
    return { ok: false, error: msg };
  }
}
