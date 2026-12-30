"use client";

import { useEffect } from "react";
import Button from "@/components/ui/Button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log only non-PII digest reference
    console.error("Route error", { digest: error.digest ?? "unknown" });
  }, [error.digest]);

  return (
    <section className="mx-auto max-w-2xl px-6 py-28 text-center">
      <h1 className="font-serif text-4xl text-chalk">Unable to load page</h1>
      <p className="mt-4 text-sm text-stone">
        An unexpected error occurred. Reference: <span className="font-mono">{error.digest ?? "N/A"}</span>
      </p>
      <div className="mt-8">
        <Button onClick={reset}>Retry</Button>
      </div>
    </section>
  );
}
