import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth";
import { listAuditLogsForPartner, listBookingsForStaff, listMattersForUser } from "@/lib/store";
import { formatDateTimeInTimezone } from "@/lib/scheduler";
import { signOutAction } from "@/app/actions/auth";
import FilingsTable from "@/components/admin/FilingsTable";
import BookingRowActions from "@/components/admin/BookingRowActions";
import Button from "@/components/ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user || !user.mfaVerified) {
    redirect("/admin/login");
  }

  const [matters, bookings, auditLogs] = await Promise.all([
    listMattersForUser(user),
    listBookingsForStaff(user),
    user.role === "partner" ? listAuditLogsForPartner() : Promise.resolve([]),
  ]);

  const manualReviewCount = matters.filter((m) => m.priority === "manual_review").length;
  const criticalCount = matters.filter((m) => m.priority === "critical").length;
  const conflictCount = matters.filter(
    (m) => m.conflictStatus === "potential_match" || m.conflictStatus === "pending"
  ).length;

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
      <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-stone">
            Signed in as {user.fullName} ({user.role})
            {user.isDemo ? " — local synthetic demo mode" : ""}
          </p>
          <h1 className="mt-2 font-serif text-4xl text-chalk">Filings Dashboard</h1>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="secondary">
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            Sign out
          </Button>
        </form>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-px border border-hairline bg-hairline lg:grid-cols-4">
        {[
          { label: "Visible matters", value: matters.length },
          { label: "Manual review", value: manualReviewCount },
          { label: "Critical window", value: criticalCount },
          { label: "Pending conflict", value: conflictCount },
        ].map((item) => (
          <div key={item.label} className="bg-surface p-5">
            <p className="text-xs text-stone">{item.label}</p>
            <p className="mt-2 font-serif text-3xl text-chalk">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <FilingsTable matters={matters} role={user.role} />
      </div>

      <div className="mt-12">
        <h2 className="font-serif text-2xl text-chalk">Consultation bookings</h2>
        <div className="mt-4 border border-hairline bg-surface">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Reference</TableHeaderCell>
                <TableHeaderCell>Requester</TableHeaderCell>
                <TableHeaderCell>Scheduled (IST)</TableHeaderCell>
                <TableHeaderCell>Conflict cleared</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {bookings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-stone">
                    No consultations scheduled yet.
                  </TableCell>
                </TableRow>
              ) : (
                bookings.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs text-chalk">{b.referenceNumber}</TableCell>
                    <TableCell className="text-chalk">{b.clientName}</TableCell>
                    <TableCell className="text-xs text-stone">
                      {formatDateTimeInTimezone(b.slotStartUtc, "Asia/Kolkata")}
                    </TableCell>
                    <TableCell className="text-xs text-chalk">
                      {b.conflictCleared ? "Yes" : "No — held"}
                    </TableCell>
                    <TableCell className="text-xs capitalize text-stone">
                      {b.status.replace("_", " ")}
                    </TableCell>
                    <TableCell className="text-right">
                      <BookingRowActions bookingId={b.id} status={b.status} role={user.role} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {user.role === "partner" && (
        <div className="mt-12">
          <h2 className="font-serif text-2xl text-chalk">Append-only audit log</h2>
          <p className="mt-1 text-xs text-stone">
            Tracks views, updates, conflict decisions, overrides, and exports. Contains zero raw client PII.
          </p>
          <div className="mt-4 border border-hairline bg-surface">
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Timestamp (UTC)</TableHeaderCell>
                  <TableHeaderCell>Role</TableHeaderCell>
                  <TableHeaderCell>Action</TableHeaderCell>
                  <TableHeaderCell>Resource</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {auditLogs.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs text-stone whitespace-nowrap">
                      {entry.createdAt}
                    </TableCell>
                    <TableCell className="text-xs capitalize text-chalk">{entry.actorRole}</TableCell>
                    <TableCell className="text-xs text-chalk">{entry.action}</TableCell>
                    <TableCell className="font-mono text-xs text-stone">
                      {entry.resourceType}:{entry.resourceId}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </section>
  );
}
