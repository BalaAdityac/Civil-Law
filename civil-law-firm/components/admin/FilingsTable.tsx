"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Download, RefreshCw, Search } from "lucide-react";
import PriorityBadge from "./PriorityBadge";
import StatuteDriftIndicator from "./StatuteDriftIndicator";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { formatPaiseToINR, totalDamagesPaise, type FilingPriority, type FirmRole, type MatterRecord } from "@/lib/types";
import { recalculateLimitationsAction } from "@/app/actions/admin";

const PRIORITY_RANK: Record<FilingPriority, number> = {
  critical: 0,
  manual_review: 1,
  elevated: 2,
  standard: 3,
};

const PAGE_SIZE = 10;

export default function FilingsTable({
  matters,
  role,
}: {
  matters: MatterRecord[];
  role: FirmRole;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [recalcMessage, setRecalcMessage] = useState<string | null>(null);
  const [recalcBusy, setRecalcBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matters
      .filter((m) => {
        if (statusFilter !== "all" && m.status !== statusFilter) return false;
        if (priorityFilter !== "all" && m.priority !== priorityFilter) return false;
        if (areaFilter !== "all" && m.practiceArea !== areaFilter) return false;
        if (!q) return true;
        return (
          m.referenceNumber.toLowerCase().includes(q) ||
          m.clientName.toLowerCase().includes(q) ||
          m.claimType.toLowerCase().includes(q) ||
          m.parties.some((p) => p.fullName.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const diff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (diff !== 0) return sortAsc ? diff : -diff;
        return sortAsc
          ? (a.computedLimitationDate ?? "9999-99-99").localeCompare(
              b.computedLimitationDate ?? "9999-99-99"
            )
          : (b.computedLimitationDate ?? "0000-00-00").localeCompare(
              a.computedLimitationDate ?? "0000-00-00"
            );
      });
  }, [matters, query, statusFilter, priorityFilter, areaFilter, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleRecalc = async () => {
    setRecalcBusy(true);
    setRecalcMessage(null);
    const res = await recalculateLimitationsAction();
    setRecalcBusy(false);
    if (!res.ok) {
      setRecalcMessage(res.error ?? "Recalculation failed.");
      return;
    }
    setRecalcMessage(
      `Recalculated ${res.summary?.processed ?? 0} matters (${res.summary?.manualReview ?? 0} manual review, ${res.summary?.critical ?? 0} critical).`
    );
  };

  return (
    <div className="border border-hairline bg-surface">
      <div className="flex flex-col gap-4 border-b border-hairline p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-stone"
              strokeWidth={1.5}
            />
            <Input
              aria-label="Search matters"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ref, party, claim"
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="intake">Intake</option>
            <option value="conflict_review">Conflict review</option>
            <option value="under_review">Under review</option>
            <option value="assigned">Assigned</option>
            <option value="mediation_pending">Mediation pending</option>
            <option value="filed">Filed</option>
            <option value="closed">Closed</option>
          </Select>

          <Select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All priorities</option>
            <option value="critical">Critical</option>
            <option value="manual_review">Manual review</option>
            <option value="elevated">Elevated</option>
            <option value="standard">Standard</option>
          </Select>

          <Select
            aria-label="Filter by practice area"
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All practice areas</option>
            <option value="contractual">Contractual</option>
            <option value="property">Property</option>
            <option value="tort">Tort</option>
            <option value="corporate">Corporate</option>
          </Select>
        </div>

        {role === "partner" && (
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" onClick={handleRecalc} disabled={recalcBusy}>
              <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
              {recalcBusy ? "Running..." : "Recalculate"}
            </Button>
            <a
              href="/api/admin/export"
              className="inline-flex items-center gap-2 border border-hairline px-4 py-2.5 text-sm font-medium text-chalk transition-colors hover:border-chalk"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Export CSV
            </a>
          </div>
        )}
      </div>

      {recalcMessage && (
        <p role="status" className="border-b border-hairline bg-ink px-5 py-2.5 text-xs text-chalk">
          {recalcMessage}
        </p>
      )}

      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Reference</TableHeaderCell>
            <TableHeaderCell>Client / Claim</TableHeaderCell>
            <TableHeaderCell>Area</TableHeaderCell>
            <TableHeaderCell>Conflict</TableHeaderCell>
            <TableHeaderCell>
              <button
                type="button"
                onClick={() => setSortAsc((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-chalk"
              >
                Priority
                <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </TableHeaderCell>
            <TableHeaderCell>Limitation</TableHeaderCell>
            <TableHeaderCell className="text-right">Exposure (INR)</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {pageRows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="py-10 text-center text-stone">
                No matters match the active filters.
              </TableCell>
            </TableRow>
          ) : (
            pageRows.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-mono text-xs text-chalk whitespace-nowrap">
                  <Link href={`/admin/matters/${m.id}`} className="underline-offset-4 hover:underline">
                    {m.referenceNumber}
                  </Link>
                </TableCell>
                <TableCell>
                  <Link href={`/admin/matters/${m.id}`} className="block font-medium text-chalk hover:underline">
                    {m.clientName}
                  </Link>
                  <span className="block text-xs text-stone">{m.claimType}</span>
                </TableCell>
                <TableCell className="capitalize text-stone">{m.practiceArea}</TableCell>
                <TableCell className="text-xs capitalize text-chalk">
                  {m.conflictStatus.replace("_", " ")}
                </TableCell>
                <TableCell>
                  <PriorityBadge priority={m.priority} />
                </TableCell>
                <TableCell>
                  <StatuteDriftIndicator
                    computedDate={m.computedLimitationDate}
                    needsManualReview={m.needsManualReview}
                  />
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-chalk whitespace-nowrap">
                  {formatPaiseToINR(totalDamagesPaise(m.damages))}
                </TableCell>
                <TableCell className="text-xs capitalize text-stone whitespace-nowrap">
                  {m.status.replace("_", " ")}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between border-t border-hairline px-5 py-3 text-xs text-stone">
        <span>
          Showing {pageRows.length} of {filtered.length} matters
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-2 py-1 text-xs"
          >
            Previous
          </Button>
          <span>
            Page {currentPage} / {totalPages}
          </span>
          <Button
            variant="ghost"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-2 py-1 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}