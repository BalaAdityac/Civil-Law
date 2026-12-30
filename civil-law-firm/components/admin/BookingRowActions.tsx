"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { manageBookingAction } from "@/app/actions/booking";
import type { BookingStatus, FirmRole } from "@/lib/types";

export default function BookingRowActions({
  bookingId,
  status,
  role,
}: {
  bookingId: string;
  status: BookingStatus;
  role: FirmRole;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "cancelled" || status === "completed") {
    return <span className="text-xs text-stone">—</span>;
  }

  const run = async (action: "confirm_after_conflict" | "cancel") => {
    setBusy(true);
    setError(null);
    const res = await manageBookingAction({ bookingId, action });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Failed");
      return;
    }
    router.refresh();
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        {status !== "confirmed" && role !== "clerk" && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => run("confirm_after_conflict")}
            className="px-2.5 py-1 text-xs"
          >
            Confirm
          </Button>
        )}
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => run("cancel")}
          className="px-2.5 py-1 text-xs"
        >
          Cancel
        </Button>
      </div>
      {error && <span className="text-[11px] text-chalk">{error}</span>}
    </div>
  );
}
