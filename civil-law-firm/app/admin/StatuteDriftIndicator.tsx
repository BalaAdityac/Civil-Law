import { cn } from "@/lib/utils";
import type { FilingPriority } from "@/lib/types";

interface Props {
  daysRemaining: number;
  driver: "statute" | "court-date";
}

export default function StatuteDriftIndicator({ daysRemaining, driver }: Props) {
  const expired = daysRemaining <= 0;

  return (
    <div className="flex flex-col">
      <span
        className={cn(
          "font-serif text-sm text-chalk",
          expired && "text-white"
        )}
      >
        {expired ? "Expired" : `${daysRemaining}d`}
      </span>
      <span className="text-[10px] uppercase tracking-wider text-stone">
        {driver === "court-date" ? "to court date" : "to statute limit"}
      </span>
    </div>
  );
}