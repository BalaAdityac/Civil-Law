"use client";

import { Plus, Trash2 } from "lucide-react";
import type { DisputeTimelineEntry } from "@/lib/types";

interface Props {
  data: DisputeTimelineEntry[];
  onChange: (data: DisputeTimelineEntry[]) => void;
}

export default function DisputeTimelineStep({ data, onChange }: Props) {
  const addEntry = () => {
    onChange([
      ...data,
      { id: crypto.randomUUID(), date: "", description: "" },
    ]);
  };

  const updateEntry = (id: string, patch: Partial<DisputeTimelineEntry>) => {
    onChange(data.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  };

  const removeEntry = (id: string) => {
    onChange(data.filter((entry) => entry.id !== id));
  };

  const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl text-chalk">Dispute Timeline</h2>
          <p className="mt-1 text-sm text-stone">
            Chronological events relevant to the dispute.
          </p>
        </div>
        <button
          type="button"
          onClick={addEntry}
          className="flex items-center gap-2 rounded-sm border border-hairline px-4 py-2 text-xs font-semibold text-chalk transition-colors duration-700 ease-out hover:border-chalk"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Event
        </button>
      </div>

      {data.length === 0 && (
        <div className="rounded-sm border border-dashed border-hairline p-8 text-center text-sm text-stone">
          No events added yet. Add the first key date in the dispute.
        </div>
      )}

      <div className="space-y-4">
        {sorted.map((entry, i) => (
          <div
            key={entry.id}
            className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-surface p-4 sm:grid-cols-[140px_1fr_auto]"
          >
            <div className="flex items-center gap-3 sm:block">
              <span className="text-xs font-semibold text-stone sm:hidden">
                #{i + 1}
              </span>
              <input
                type="date"
                value={entry.date}
                onChange={(e) => updateEntry(entry.id, { date: e.target.value })}
                className="input-base"
              />
            </div>
            <input
              value={entry.description}
              onChange={(e) =>
                updateEntry(entry.id, { description: e.target.value })
              }
              placeholder="Describe what occurred on this date..."
              className="input-base"
            />
            <button
              type="button"
              onClick={() => removeEntry(entry.id)}
              className="flex items-center justify-center rounded-sm border border-hairline px-3 text-stone transition-colors duration-700 ease-out hover:border-chalk hover:text-chalk"
              aria-label="Remove event"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}