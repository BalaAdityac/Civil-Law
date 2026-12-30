"use client";

import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatSlotInTimezone, type TimeSlot } from "@/lib/scheduler";

interface Props {
  slots: TimeSlot[];
  timeZone: string;
  selectedSlotId: string | null;
  onSelect: (slot: TimeSlot) => void;
}

export default function SlotGrid({ slots, timeZone, selectedSlotId, onSelect }: Props) {
  if (slots.length === 0) {
    return (
      <div className="border border-dashed border-hairline p-8 text-center text-sm text-stone">
        No slots available for this date.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {slots.map((slot) => {
        const isSelected = slot.id === selectedSlotId;
        const label = formatSlotInTimezone(slot.startUtc, timeZone);

        return (
          <button
            key={slot.id}
            type="button"
            disabled={!slot.available}
            onClick={() => onSelect(slot)}
            className={cn(
              "flex items-center justify-center gap-2 border px-4 py-3 text-sm font-medium transition-colors",
              isSelected
                ? "border-white bg-white text-ink"
                : "border-hairline bg-ink text-chalk hover:border-chalk",
              !slot.available &&
                "cursor-not-allowed border-hairline text-stone line-through opacity-60"
            )}
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}