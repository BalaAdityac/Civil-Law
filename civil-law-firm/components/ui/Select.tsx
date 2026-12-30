"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export default function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("input-base appearance-auto bg-ink", className)} {...props}>
      {children}
    </select>
  );
}
