"use server";

import { headers } from "next/headers";
import { fullIntakeSchema } from "@/lib/schemas";
import { createIntakeMatter } from "@/lib/store";
import {
  checkRateLimit,
  extractClientKey,
  isSameOriginRequest,
  safeLogEvent,
  verifyBotToken,
} from "@/lib/security";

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
  if (!isSameOriginRequest(hdrs)) {
    safeLogEvent("csrf_origin_rejected", { route: "submitCaseAssessment", code: "bad_origin", status: 403 });
    return { ok: false, error: "Request origin rejected." };
  }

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
      error: parsed.error.issues[0]?.message ?? "Please review the highlighted fields before submitting.",
      fieldErrors: flat as Record<string, string[]>,
    };
  }

  const botOk = await verifyBotToken(
    parsed.data.damages.turnstileToken,
    undefined,
    parsed.data.damages.websiteHoneypot
  );
  if (!botOk) {
    return { ok: false, error: "Verification check failed. Please retry." };
  }

  try {
    const result = await createIntakeMatter(parsed.data);
    safeLogEvent("intake_submitted", { route: "submitCaseAssessment", code: result.priority, status: 201 });
    return {
      ok: true,
      referenceNumber: result.referenceNumber,
      // Always return a neutral public status to avoid exposing client/party existence as an oracle.
      conflictStatus: "pending",
      mediationRequired: result.mediationRequired,
    };
  } catch (err) {
    const isUnconfigured =
      err instanceof Error && err.message.includes("Database backend is not configured");
    safeLogEvent("intake_failed", {
      route: "submitCaseAssessment",
      code: isUnconfigured ? "backend_unconfigured" : "storage_error",
      status: 500,
    });
    return {
      ok: false,
      error: isUnconfigured
        ? "Intake database is not connected in this deployment yet. Configure Supabase environment variables (or set ALLOW_DEMO_MODE=true on preview environments)."
        : "Unable to record your submission right now. Please try again later.",
    };
  }
}
