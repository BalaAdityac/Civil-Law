"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormProgressBarProps {
  steps: string[];
  currentStep: number;
}

export default function FormProgressBar({
  steps,
  currentStep,
}: FormProgressBarProps) {
  return (
    <div className="flex items-center">
      {steps.map((label, i) => {
        const isComplete = i < currentStep;
        const isActive = i === currentStep;

        return (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold transition-all duration-700 ease-out",
                  isComplete && "border-white bg-white text-black",
                  isActive && "border-chalk text-chalk",
                  !isComplete && !isActive && "border-hairline text-stone"
                )}
              >
                {isComplete ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={cn(
                  "hidden text-[11px] uppercase tracking-wider sm:block",
                  isActive || isComplete ? "text-chalk" : "text-stone"
                )}
              >
                {label}
              </span>
            </div>

            {i < steps.length - 1 && (
              <div className="mx-2 h-px flex-1 bg-hairline">
                <motion.div
                  initial={{ width: "0%" }}
                  animate={{ width: isComplete ? "100%" : "0%" }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="h-px bg-white"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}