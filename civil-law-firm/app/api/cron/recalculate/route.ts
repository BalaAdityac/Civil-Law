import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { recalculateAllLimitations } from "@/lib/store";
import { safeLogEvent } from "@/lib/security";

export const dynamic = "force-dynamic";

function verifyCronSecret(request: NextRequest): boolean {
  const configured = process.env.CRON_SECRET;
  if (!configured || configured.length < 16) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${configured}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Scheduled job endpoint for daily limitation recalculation and escalation alerts.
 * Trigger via Vercel Cron / Supabase pg_cron with Authorization: Bearer $CRON_SECRET.
 */
export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await recalculateAllLimitations();
    safeLogEvent("cron_limitation_recalc", {
      route: "/api/cron/recalculate",
      code: `manual:${summary.manualReview}:critical:${summary.critical}`,
      status: 200,
    });
    return NextResponse.json({ ok: true, ...summary, runAt: new Date().toISOString() });
  } catch {
    safeLogEvent("cron_limitation_recalc_failed", {
      route: "/api/cron/recalculate",
      code: "error",
      status: 500,
    });
    return NextResponse.json({ ok: false, error: "Recalculation failed" }, { status: 500 });
  }
}
