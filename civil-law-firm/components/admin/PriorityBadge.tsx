"use client";

export default function PriorityBadge({ priority }: { priority: "routine" | "urgent" | "emergency" }) {
  const colors = {
    routine: "text-stone border-border-hairline bg-surface/30",
    urgent: "text-amber-400 border-amber-500/30 bg-amber-500/5",
    emergency: "text-red-400 border-red-500/30 bg-red-500/5"
  };

  return (
    <span className={`inline-block px-2 py-0.5 text-[10px] uppercase font-semibold tracking-wider border ${colors[priority]}`}>
      {priority}
    </span>
  );
}