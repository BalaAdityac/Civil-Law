"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
}

export default function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-none px-5 py-2.5 text-sm font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" && "bg-cta text-ink hover:bg-chalk/90",
        variant === "secondary" &&
          "border border-hairline bg-transparent text-chalk hover:border-chalk hover:bg-surface-elevated",
        variant === "ghost" && "text-stone hover:text-chalk",
        className
      )}
      {...props}
    />
  );
}