"use client";

import { cn } from "@/lib/utils";
import type { FilingPriority } from "@/lib/types";

const LABELS: Record<FilingPriority, string> = {
  manual_review: "Manual review",
  critical: "Critical",
  elevated: "Elevated",
  standard: "Standard",
};

const STYLES: Record<FilingPriority, string> = {
  manual_review: "border-chalk bg-ink text-chalk",
  critical: "border-white bg-white text-ink font-semibold",
  elevated: "border-stone bg-surface-elevated text-chalk",
  standard: "border-hairline bg-ink text-stone",
};

export default function PriorityBadge({ priority }: { priority: FilingPriority }) {
  return (
    <span
      className={cn(
        "inline-block border px-2 py-0.5 text-xs whitespace-nowrap",
        STYLES[priority]
      )}
    >
      {LABELS[priority]}
    </span>
  );
}