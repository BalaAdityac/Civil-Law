import { NextResponse } from "next/server";
import { isDemoModeAllowed, isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    backend: isSupabaseConfigured()
      ? "supabase"
      : isDemoModeAllowed()
        ? "demo"
        : "unconfigured",
  });
}
