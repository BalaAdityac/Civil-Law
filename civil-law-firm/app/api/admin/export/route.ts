import { NextResponse } from "next/server";
import { AuthError, requireStaffUser } from "@/lib/auth";
import { appendAuditLog, listMattersForUser } from "@/lib/store";
import { totalDamagesPaise } from "@/lib/types";

export const dynamic = "force-dynamic";

function csvCell(value: string | number | boolean | null | undefined): string {
  const raw = String(value ?? "");
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  try {
    const user = await requireStaffUser({ permission: "export:csv" });
    const matters = await listMattersForUser(user);

    const header = [
      "reference_number",
      "practice_area",
      "status",
      "priority",
      "conflict_status",
      "computed_limitation_date",
      "needs_manual_review",
      "total_damages_paise",
      "mediation_status",
    ].join(",");

    const rows = matters.map((m) =>
      [
        csvCell(m.referenceNumber),
        csvCell(m.practiceArea),
        csvCell(m.status),
        csvCell(m.priority),
        csvCell(m.conflictStatus),
        csvCell(m.computedLimitationDate),
        csvCell(m.needsManualReview),
        csvCell(totalDamagesPaise(m.damages)),
        csvCell(m.mediationStatus),
      ].join(",")
    );

    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "export",
      resourceType: "matters_csv",
      resourceId: "batch",
      metadata: { row_count: rows.length },
    });

    return new NextResponse([header, ...rows].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="matters-summary.csv"',
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
