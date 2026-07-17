"use client";

import type { CivilCaseIntake } from "@/lib/types";

interface DisputeTimelineProps {
  data: CivilCaseIntake["timeline"];
  onChange: (timeline: CivilCaseIntake["timeline"]) => void;
}

export default function DisputeTimelineStep({ data, onChange }: DisputeTimelineProps) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Statute Timeline Valuation</h3>
      <p className="text-sm text-stone leading-relaxed">
        Log critical timeline nodes here to evaluate actionable breach matrices.
      </p>
      <div className="border border-border-hairline bg-surface/50 p-4 text-xs text-stone">
        {data.length === 0 ? "No events mapped to chronological index matrix yet." : `${data.length} events logged`}
      </div>
    </div>
  );
}