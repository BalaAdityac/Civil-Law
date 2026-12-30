"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormProgressBarProps {
  steps: string[];
  currentStep: number;
  onStepSelect?: (index: number) => void;
}

export default function FormProgressBar({
  steps,
  currentStep,
  onStepSelect,
}: FormProgressBarProps) {
  return (
    <ol
      className="grid w-full items-start"
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      aria-label="Form progress"
    >
      {steps.map((label, i) => {
        const isComplete = i < currentStep;
        const isActive = i === currentStep;
        const isClickable = Boolean(onStepSelect && i < currentStep);

        return (
          <li key={label} className="relative flex flex-col items-center px-1 text-center">
            {/* Connector line to the right of each circle except the last */}
            {i < steps.length - 1 && (
              <div
                aria-hidden
                className="absolute top-[18px] left-1/2 h-px w-full bg-hairline"
              >
                <div
                  className={cn(
                    "h-full bg-white transition-all duration-300",
                    isComplete ? "w-full" : "w-0"
                  )}
                />
              </div>
            )}

            <button
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepSelect?.(i)}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "relative z-10 flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                isComplete && "border-white bg-white text-ink",
                isActive && "border-chalk bg-ink text-chalk",
                !isComplete && !isActive && "border-hairline bg-ink text-stone",
                isClickable ? "cursor-pointer hover:opacity-85" : "cursor-default"
              )}
            >
              {isComplete ? <Check className="h-4 w-4" strokeWidth={2} /> : i + 1}
            </button>

            <span
              className={cn(
                "mt-2 hidden text-[11px] leading-tight uppercase tracking-wider sm:block",
                isActive || isComplete ? "text-chalk" : "text-stone"
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}