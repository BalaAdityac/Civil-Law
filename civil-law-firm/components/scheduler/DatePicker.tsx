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
    <div className="flex gap-3 overflow-x-auto pb-2">
      {days.map((day) => {
        const { weekday, day: dayNum, month } = formatDayLabel(day.date);
        const availableCount = day.slots.filter((s) => s.available).length;
        const isSelected = day.date === selectedDate;

        return (
          <button
            key={day.date}
            type="button"
            onClick={() => onSelect(day.date)}
            disabled={availableCount === 0}
            className={cn(
              "flex min-w-[84px] flex-col items-center gap-1 rounded-sm border px-4 py-4 transition-all duration-700 ease-out",
              isSelected
                ? "border-white bg-white text-black"
                : "border-hairline text-stone hover:border-chalk hover:text-chalk",
              availableCount === 0 && "cursor-not-allowed opacity-30"
            )}
          >
            <span className="text-[10px] font-semibold uppercase tracking-widest">
              {weekday}
            </span>
            <span className="font-serif text-2xl">{dayNum}</span>
            <span className="text-[10px] uppercase tracking-widest">
              {month}
            </span>
            <span
              className={cn(
                "mt-1 text-[10px]",
                isSelected ? "text-black/60" : "text-stone/70"
              )}
            >
              {availableCount} open
            </span>
          </button>
        );
      })}
    </div>
  );
}