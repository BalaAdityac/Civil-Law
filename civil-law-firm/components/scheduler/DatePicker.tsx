"use client";

import { formatDayLabel } from "@/lib/scheduler";
import { cn } from "@/lib/utils";
import type { DaySchedule } from "@/lib/scheduler";

interface Props {
  days: DaySchedule[];
  selectedDate: string;
  onSelect: (date: string) => void;
}

export default function DatePicker({ days, selectedDate, onSelect }: Props) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2" role="tablist" aria-label="Available dates">
      {days.map((day) => {
        const { weekday, day: dayNum, month } = formatDayLabel(day.date);
        const availableCount = day.slots.filter((s) => s.available).length;
        const isSelected = day.date === selectedDate;

        return (
          <button
            key={day.date}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(day.date)}
            disabled={availableCount === 0}
            className={cn(
              "flex min-w-[88px] flex-col items-center gap-1 border px-4 py-3.5 transition-colors",
              isSelected
                ? "border-white bg-white text-ink"
                : "border-hairline bg-ink text-stone hover:border-chalk hover:text-chalk",
              availableCount === 0 && "cursor-not-allowed opacity-50"
            )}
          >
            <span className="text-xs font-medium">{weekday}</span>
            <span className="font-serif text-2xl leading-none">{dayNum}</span>
            <span className="text-xs">{month}</span>
            <span className={cn("mt-1 text-xs", isSelected ? "text-ink" : "text-stone")}>
              {availableCount} open
            </span>
          </button>
        );
      })}
    </div>
  );
}