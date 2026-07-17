"use client";

import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimeSlot } from "@/lib/scheduler";

interface Props {
  slots: TimeSlot[];
  selectedSlotId: string | null;
  onSelect: (slot: TimeSlot) => void;
}

export default function SlotGrid({ slots, selectedSlotId, onSelect }: Props) {
  if (slots.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-hairline p-10 text-center text-sm text-stone">
        No slots configured for this date.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {slots.map((slot) => {
        const isSelected = slot.id === selectedSlotId;

        return (
          <button
            key={slot.id}
            type="button"
            disabled={!slot.available}
            onClick={() => onSelect(slot)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-sm border px-4 py-3.5 text-sm font-medium transition-all duration-700 ease-out",
              isSelected
                ? "border-white bg-white text-black"
                : "border-hairline text-chalk hover:border-chalk",
              !slot.available &&
                "cursor-not-allowed border-hairline/50 text-stone/40 line-through"
            )}
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
            {slot.time}
          </button>
        );
      })}
    </div>
  );
}