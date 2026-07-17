"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export default function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-sm border border-border-hairline bg-surface p-6 text-chalk",
        className
      )}
      {...props}
    />
  );
}