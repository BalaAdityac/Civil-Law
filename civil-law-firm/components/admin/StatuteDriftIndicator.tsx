"use client";

import { AlertTriangle } from "lucide-react";

export default function StatuteDriftIndicator({ daysRemaining }: { daysRemaining: number }) {
  const isCritical = daysRemaining <= 30;
  
  if (!isCritical) return <span className="text-stone">{daysRemaining} days</span>;

  return (
    <span className="flex items-center gap-1.5 text-red-400 font-medium text-xs uppercase tracking-wider">
      <AlertTriangle className="h-3.5 w-3.5" />
      CRITICAL DRIFT ({daysRemaining}d)
    </span>
  );
}