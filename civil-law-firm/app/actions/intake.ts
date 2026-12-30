"use server";

import { headers } from "next/headers";
import { fullIntakeSchema } from "@/lib/schemas";
import { createIntakeMatter } from "@/lib/store";
import { checkRateLimit, extractClientKey, safeLogEvent, verifyBotToken } from "@/lib/security";

export interface IntakeActionResult {
  ok: boolean;
  referenceNumber?: string;
  conflictStatus?: "pending" | "potential_match" | "cleared" | "blocked";
  mediationRequired?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Public intake Server Action.
 * Security note: Never return matched existing party names to unauthenticated callers
 * (that would leak confidential client roster information).
 */
export async function submitCaseAssessment(rawInput: unknown): Promise<IntakeActionResult> {
  const hdrs = await headers();
  const rl = await checkRateLimit(`intake:${extractClientKey(hdrs)}`, 6, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Rate limit reached. Please try again in ${rl.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = fullIntakeSchema.safeParse(rawInput);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error: "Please review the highlighted fields before submitting.",
      fieldErrors: flat as Record<string, string[]>,
    };
  }

  const botOk = await verifyBotToken(parsed.data.damages.turnstileToken);
  if (!botOk) {
    return { ok: false, error: "Verification check failed. Please retry." };
  }

  try {
    const result = await createIntakeMatter(parsed.data);
    safeLogEvent("intake_submitted", { route: "submitCaseAssessment", code: result.priority, status: 201 });
    return {
      ok: true,
      referenceNumber: result.referenceNumber,
      conflictStatus: result.conflictStatus,
      mediationRequired: result.mediationRequired,
    };
  } catch {
    safeLogEvent("intake_failed", { route: "submitCaseAssessment", code: "storage_error", status: 500 });
    return {
      ok: false,
      error: "Unable to record your submission right now. Please try again later.",
    };
  }
}
