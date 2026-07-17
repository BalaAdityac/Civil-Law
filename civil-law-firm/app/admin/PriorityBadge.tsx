import { cn } from "@/lib/utils";
import type { FilingPriority } from "@/lib/types";

const LABELS: Record<FilingPriority, string> = {
  critical: "Critical",
  elevated: "Elevated",
  standard: "Standard",
};

export default function PriorityBadge({ priority }: { priority: FilingPriority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
        priority === "critical" && "border-white bg-white text-black",
        priority === "elevated" && "border-chalk text-chalk",
        priority === "standard" && "border-hairline text-stone"
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          priority === "critical" && "bg-black",
          priority === "elevated" && "bg-chalk",
          priority === "standard" && "bg-stone"
        )}
      />
      {LABELS[priority]}
    </span>
  );
}