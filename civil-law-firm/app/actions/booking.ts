"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { AuthError, requireStaffUser } from "@/lib/auth";
import { bookingActionSchema, bookingCreateSchema } from "@/lib/schemas";
import {
  createConsultationBooking,
  listPublicBookingsSnapshot,
  manageBookingRecord,
} from "@/lib/store";
import { generateAvailabilitySchedule, type DaySchedule } from "@/lib/scheduler";
import {
  checkRateLimit,
  extractClientKey,
  isSameOriginRequest,
  safeLogEvent,
  verifyBotToken,
} from "@/lib/security";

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
  if (!isSameOriginRequest(hdrs)) {
    safeLogEvent("csrf_origin_rejected", { route: "createBookingAction", code: "bad_origin", status: 403 });
    return { ok: false, error: "Request origin rejected." };
  }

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

  const botOk = await verifyBotToken(
    parsed.data.turnstileToken,
    undefined,
    parsed.data.websiteHoneypot
  );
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
    const msg = err instanceof Error ? err.message : "";
    const safeMessages = [
      "Invalid slot time range.",
      "Consultation slots must be exactly 30 minutes.",
      "Cannot book a consultation slot in the past.",
      "Consultations are only available Monday through Friday.",
      "Selected time is outside available consultation hours.",
      "Selected date is a court holiday.",
      "That consultation slot was just reserved. Please select another time.",
      "That consultation slot is already reserved. Please select another time.",
      "Booking slot must be within 60 days.",
    ];
    const isSafe =
      safeMessages.includes(msg) || msg.startsWith("Consultation slots can only be booked");
    safeLogEvent("booking_failed", {
      route: "createBookingAction",
      code: isSafe ? "validation_or_conflict" : "storage_error",
      status: isSafe ? 409 : 500,
    });
    return {
      ok: false,
      error: isSafe ? msg : "Could not reserve slot right now. Please try again later.",
    };
  }
}

export async function manageBookingAction(rawInput: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const user = await requireStaffUser({ permission: "booking:manage" });
    const parsed = bookingActionSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid booking action." };
    }
    await manageBookingRecord(user, parsed.data);
    revalidatePath("/admin");
    revalidatePath("/schedule");
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, error: err.message };
    }
    const msg = err instanceof Error ? err.message : "";
    const safeManageMessages = [
      "Booking not found",
      "Only an associate or partner can confirm conflict clearance for a consultation.",
      "New slot start and end times are required to reschedule.",
      "The requested new slot overlaps an existing booking.",
      "Invalid slot time range.",
      "Consultation slots must be exactly 30 minutes.",
      "Cannot book a consultation slot in the past.",
      "Consultations are only available Monday through Friday.",
      "Selected time is outside available consultation hours.",
      "Selected date is a court holiday.",
    ];
    const isSafe =
      safeManageMessages.includes(msg) || msg.startsWith("Consultation slots can only be booked");
    safeLogEvent("booking_manage_failed", {
      route: "manageBookingAction",
      code: isSafe ? "validation_or_conflict" : "storage_error",
      status: isSafe ? 400 : 500,
    });
    return { ok: false, error: isSafe ? msg : "Failed to update booking." };
  }
}
