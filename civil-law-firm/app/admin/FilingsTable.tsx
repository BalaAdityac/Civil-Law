"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ShieldAlert } from "lucide-react";
import { MOCK_FILINGS } from "@/lib/mock-data";
import { getFilingUrgency } from "@/lib/statute";
import PriorityBadge from "./PriorityBadge";
import StatuteDriftIndicator from "./StatuteDriftIndicator";
import { cn } from "@/lib/utils";
import type { FilingPriority } from "@/lib/types";

const PRIORITY_WEIGHT: Record<FilingPriority, number> = {
  critical: 0,
  elevated: 1,
  standard: 2,
};

const STATUS_LABELS: Record<string, string> = {
  intake: "Intake",
  "under-review": "Under Review",
  assigned: "Assigned",
  filed: "Filed",
};

export default function FilingsTable() {
  const [sortAsc, setSortAsc] = useState(true);

  const rows = useMemo(() => {
    const withUrgency = MOCK_FILINGS.map((filing) => ({
      filing,
      urgency: getFilingUrgency(
        filing.incidentDate,
        filing.statuteLimitYears,
        filing.courtDate
      ),
    }));

    return withUrgency.sort((a, b) => {
      const weightDiff =
        PRIORITY_WEIGHT[a.urgency.priority] - PRIORITY_WEIGHT[b.urgency.priority];
      if (weightDiff !== 0) return sortAsc ? weightDiff : -weightDiff;
      return sortAsc
        ? a.urgency.daysRemaining - b.urgency.daysRemaining
        : b.urgency.daysRemaining - a.urgency.daysRemaining;
    });
  }, [sortAsc]);

  const criticalCount = rows.filter((r) => r.urgency.priority === "critical").length;

  return (
    <div className="rounded-sm border border-hairline bg-surface">
      <div className="flex flex-col gap-4 border-b border-hairline p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl text-chalk">Active Filings</h2>
          <p className="mt-1 text-xs text-stone">
            {rows.length} matters — sorted by filing priority
          </p>
        </div>

        {criticalCount > 0 && (
          <div className="flex items-center gap-2 rounded-sm border border-white bg-white px-3 py-1.5 text-xs font-semibold text-black">
            <ShieldAlert className="h-3.5 w-3.5" />
            {criticalCount} critical — statute or court date within window
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-hairline text-[11px] uppercase tracking-wider text-stone">
              <th className="px-6 py-4 font-medium">Case</th>
              <th className="px-6 py-4 font-medium">Client</th>
              <th className="px-6 py-4 font-medium">Category</th>
              <th className="px-6 py-4 font-medium">Opposing Party</th>
              <th className="px-6 py-4 font-medium">Est. Damages</th>
              <th className="px-6 py-4 font-medium">
                <button
                  type="button"
                  onClick={() => setSortAsc((v) => !v)}
                  className="flex items-center gap-1.5 transition-colors duration-700 ease-out hover:text-chalk"
                >
                  Drift
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-6 py-4 font-medium">Priority</th>
              <th className="px-6 py-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ filing, urgency }) => (
              <tr
                key={filing.id}
                className="border-b border-hairline/60 transition-colors duration-700 ease-out hover:bg-[#161616]"
              >
                <td className="px-6 py-4 font-mono text-xs text-stone">{filing.id}</td>
                <td className="px-6 py-4">
                  <p className="text-chalk">{filing.clientName}</p>
                  {filing.organization && (
                    <p className="text-xs text-stone">{filing.organization}</p>
                  )}
                </td>
                <td className="px-6 py-4 text-stone capitalize">
                  {filing.caseCategory}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className="text-stone">{filing.opposingParty}</span>
                    {filing.conflictFlag && (
                      <span
                        className="rounded-sm border border-hairline px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-chalk"
                        title="Flagged during conflict check"
                      >
                        Conflict
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-chalk">
                  ${filing.estimatedAmount.toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <StatuteDriftIndicator
                    daysRemaining={urgency.daysRemaining}
                    driver={urgency.driver}
                  />
                </td>
                <td className="px-6 py-4">
                  <PriorityBadge priority={urgency.priority} />
                </td>
                <td className="px-6 py-4">
                  <span
                    className={cn(
                      "text-xs",
                      filing.status === "filed" ? "text-chalk" : "text-stone"
                    )}
                  >
                    {STATUS_LABELS[filing.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}