"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export default function Input({ className, type = "text", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(
        "w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none placeholder:text-stone/50",
        className
      )}
      {...props}
    />
  );
}