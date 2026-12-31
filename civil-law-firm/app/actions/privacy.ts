"use server";

import { headers } from "next/headers";
import { grievanceRequestSchema } from "@/lib/schemas";
import { createGrievanceRequest } from "@/lib/store";
import {
  checkRateLimit,
  extractClientKey,
  isSameOriginRequest,
  safeLogEvent,
  verifyBotToken,
} from "@/lib/security";

export interface GrievanceActionResult {
  ok: boolean;
  referenceNumber?: string;
  error?: string;
}

export async function submitGrievanceRequest(rawInput: unknown): Promise<GrievanceActionResult> {
  const hdrs = await headers();
  if (!isSameOriginRequest(hdrs)) {
    return { ok: false, error: "Request origin rejected." };
  }
  const rl = await checkRateLimit(`grievance:${extractClientKey(hdrs)}`, 5, 60_000);
  if (!rl.allowed) {
    return { ok: false, error: `Please wait ${rl.retryAfterSeconds}s before submitting again.` };
  }

  const parsed = grievanceRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your request details." };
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
    const rec = await createGrievanceRequest({
      requestType: parsed.data.requestType,
      requesterEmail: parsed.data.requesterEmail,
      details: parsed.data.details,
    });
    safeLogEvent("grievance_submitted", { route: "submitGrievanceRequest", code: parsed.data.requestType, status: 201 });
    return { ok: true, referenceNumber: rec.referenceNumber };
  } catch (err) {
    const isUnconfigured =
      err instanceof Error && err.message.includes("Database backend is not configured");
    safeLogEvent("grievance_failed", {
      route: "submitGrievanceRequest",
      code: isUnconfigured ? "backend_unconfigured" : "storage_error",
      status: 500,
    });
    return {
      ok: false,
      error: isUnconfigured
        ? "Privacy request database is not connected in this deployment yet. Configure Supabase environment variables."
        : "Could not submit your request. Please try again later.",
    };
  }
}
