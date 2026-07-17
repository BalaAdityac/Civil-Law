"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export default function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-sm px-6 py-3 text-sm font-semibold transition-all duration-700 ease-out disabled:cursor-not-allowed disabled:opacity-30",
        variant === "primary" && "bg-cta text-ink hover:bg-chalk",
        variant === "secondary" && "border border-border-hairline bg-transparent text-chalk hover:bg-surface hover:border-chalk",
        className
      )}
      {...props}
    />
  );
}