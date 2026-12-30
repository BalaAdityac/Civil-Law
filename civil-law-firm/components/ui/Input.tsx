"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export default function Input({
  className,
  type = "text",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn("input-base", className)} {...props} />;
}