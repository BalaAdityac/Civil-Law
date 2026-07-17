"use client";

import type { CivilCaseIntake } from "@/lib/types";

interface ConflictCheckProps {
  data: CivilCaseIntake["conflictCheck"];
  onChange: (conflictCheck: CivilCaseIntake["conflictCheck"]) => void;
}

export default function ConflictCheckStep({ data, onChange }: ConflictCheckProps) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Adverse Conflict Screening</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs uppercase tracking-wider text-stone mb-2">Opposing Party Name</label>
          <input
            type="text"
            value={data.opposingPartyName}
            onChange={(e) => onChange({ ...data, opposingPartyName: e.target.value })}
            placeholder="Target Individual or Competitor"
            className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-stone mb-2">Opposing Organization</label>
          <input
            type="text"
            value={data.opposingOrganization}
            onChange={(e) => onChange({ ...data, opposingOrganization: e.target.value })}
            placeholder="Target Entity Legal Name"
            className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none"
          />
        </div>
      </div>
    </div>
  );
}