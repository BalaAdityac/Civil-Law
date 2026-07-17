"use client";

import type { CivilCaseIntake } from "@/lib/types";

interface DamagesEstimationProps {
  data: CivilCaseIntake["damages"];
  onChange: (damages: CivilCaseIntake["damages"]) => void;
}

export default function DamagesEstimationStep({ data, onChange }: DamagesEstimationProps) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Monetary Exposure Scale</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs uppercase tracking-wider text-stone mb-2">Estimated Amount Value</label>
          <input
            type="number"
            value={data.estimatedAmount}
            onChange={(e) => onChange({ ...data, estimatedAmount: Number(e.target.value) })}
            placeholder="500000"
            className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-stone mb-2">Damages Type Classification</label>
          <input
            type="text"
            value={data.damagesType}
            onChange={(e) => onChange({ ...data, damagesType: e.target.value as any })}
            placeholder="property, economic, non-economic, punitive, unspecified"
            className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none"
          />
        </div>
      </div>
    </div>
  );
}