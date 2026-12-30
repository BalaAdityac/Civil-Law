import { AlertTriangle, Clock } from "lucide-react";

export default function StatuteDriftIndicator({
  computedDate,
  needsManualReview,
}: {
  computedDate: string | null;
  needsManualReview: boolean;
}) {
  if (needsManualReview || !computedDate) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-chalk">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
        Review required
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-stone">
      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
      {computedDate}
    </span>
  );
}