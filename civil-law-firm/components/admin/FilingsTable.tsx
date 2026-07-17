"use client";

import PriorityBadge from "./PriorityBadge";
import StatuteDriftIndicator from "./StatuteDriftIndicator";

const MOCK_FILINGS = [
  { id: "1", client: "Alpha Corp", opposing: "Omega LLC", area: "Corporate", priority: "emergency", daysLeft: 12 },
  { id: "2", client: "Devon Estates", opposing: "City Zoning", area: "Property", priority: "urgent", daysLeft: 28 },
  { id: "3", client: "H. Vance", opposing: "Apex Insurance", area: "Tort", priority: "routine", daysLeft: 140 },
];

export default function FilingsTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border-hairline text-[11px] uppercase tracking-widest text-stone">
            <th className="py-4 px-4 font-semibold">Client File</th>
            <th className="py-4 px-4 font-semibold">Opposing Party</th>
            <th className="py-4 px-4 font-semibold">Jurisdiction</th>
            <th className="py-4 px-4 font-semibold">Priority</th>
            <th className="py-4 px-4 font-semibold text-right">Statute Window</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-hairline text-sm">
          {MOCK_FILINGS.map((filing) => (
            <tr key={filing.id} className="hover:bg-surface/30 transition-colors duration-300">
              <td className="py-4 px-4 font-serif text-chalk">{filing.client}</td>
              <td className="py-4 px-4 text-stone">{filing.opposing}</td>
              <td className="py-4 px-4 text-xs tracking-wide">{filing.area}</td>
              <td className="py-4 px-4"><PriorityBadge priority={filing.priority as any} /></td>
              <td className="py-4 px-4 text-right"><StatuteDriftIndicator daysRemaining={filing.daysLeft} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}