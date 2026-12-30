"use server";

import { headers } from "next/headers";
import { grievanceRequestSchema } from "@/lib/schemas";
import { createGrievanceRequest } from "@/lib/store";
import { checkRateLimit, extractClientKey, isSameOriginRequest, safeLogEvent } from "@/lib/security";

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

  try {
    const rec = await createGrievanceRequest(parsed.data);
    safeLogEvent("grievance_submitted", { route: "submitGrievanceRequest", code: parsed.data.requestType, status: 201 });
    return { ok: true, referenceNumber: rec.referenceNumber };
  } catch {
    return { ok: false, error: "Could not submit your request. Please try again later." };
  }
}
