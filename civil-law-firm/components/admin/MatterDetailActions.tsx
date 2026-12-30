"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import {
  decideConflictAction,
  overrideLimitationAction,
  updateMatterAction,
} from "@/app/actions/admin";
import type { FirmRole, MatterRecord, MatterStatus, MediationStatus } from "@/lib/types";

export default function MatterDetailActions({
  matter,
  role,
}: {
  matter: MatterRecord;
  role: FirmRole;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<MatterStatus>(matter.status);
  const [mediationStatus, setMediationStatus] = useState<MediationStatus>(matter.mediationStatus);
  const [assignedTo, setAssignedTo] = useState(matter.assignedTo ?? "");
  const [notes, setNotes] = useState(matter.internalNotes ?? "");
  const [conflictNotes, setConflictNotes] = useState("");
  const [overrideDate, setOverrideDate] = useState(matter.limitationOverrideDate ?? "");
  const [overrideReason, setOverrideReason] = useState(matter.limitationOverrideReason ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canEdit = role === "partner" || role === "associate";
  const canOverride = role === "partner";

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, successText: string) => {
    setBusy(true);
    setMessage(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) {
      setMessage(res.error ?? "Action failed.");
      return;
    }
    setMessage(successText);
    router.refresh();
  };

  if (!canEdit) {
    return (
      <p className="border border-hairline bg-surface p-5 text-sm text-stone">
        Read-only clerk view. Conflict decisions, status changes, and limitation overrides require associate or partner authority.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div role="status" className="border border-chalk bg-surface px-4 py-3 text-sm text-chalk">
          {message}
        </div>
      )}

      {/* Conflict decision */}
      <div className="border border-hairline bg-surface p-6">
        <h2 className="font-serif text-xl text-chalk">Conflict decision</h2>
        <p className="mt-1 text-xs text-stone">
          Record the rationale before clearing or blocking this matter. Logged append-only in audit_logs.
        </p>
        <div className="mt-4 space-y-3">
          <Input
            value={conflictNotes}
            onChange={(e) => setConflictNotes(e.target.value)}
            placeholder="Mandatory rationale (minimum 10 characters)"
          />
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={busy || conflictNotes.trim().length < 10}
              onClick={() =>
                run(
                  () =>
                    decideConflictAction({
                      matterId: matter.id,
                      decision: "cleared",
                      notes: conflictNotes,
                    }),
                  "Conflict check marked cleared."
                )
              }
            >
              Clear conflict
            </Button>
            <Button
              variant="secondary"
              disabled={busy || conflictNotes.trim().length < 10}
              onClick={() =>
                run(
                  () =>
                    decideConflictAction({
                      matterId: matter.id,
                      decision: "blocked",
                      notes: conflictNotes,
                    }),
                  "Conflict check marked blocked and matter closed."
                )
              }
            >
              Block matter
            </Button>
          </div>
        </div>
      </div>

      {/* Workflow & notes */}
      <div className="border border-hairline bg-surface p-6">
        <h2 className="font-serif text-xl text-chalk">Workflow and notes</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-stone">Matter status</span>
            <Select value={status} onChange={(e) => setStatus(e.target.value as MatterStatus)}>
              <option value="intake">Intake</option>
              <option value="conflict_review">Conflict review</option>
              <option value="under_review">Under review</option>
              <option value="assigned">Assigned</option>
              <option value="mediation_pending">Mediation pending</option>
              <option value="filed">Filed</option>
              <option value="closed">Closed</option>
            </Select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-stone">Mediation (s. 12A)</span>
            <Select
              value={mediationStatus}
              onChange={(e) => setMediationStatus(e.target.value as MediationStatus)}
            >
              <option value="not_applicable">Not applicable</option>
              <option value="required_pending">Required — pending</option>
              <option value="in_progress">In progress</option>
              <option value="non_starter">Non-starter report issued</option>
              <option value="settled">Settled</option>
              <option value="exempt_urgent_relief">Exempt — urgent relief</option>
            </Select>
          </label>
        </div>
        {canOverride && (
          <label className="mt-4 block">
            <span className="mb-1 block text-xs text-stone">Assigned counsel ID (partner only)</span>
            <Input
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="e.g., demo-associate-1 or Supabase user UUID"
            />
          </label>
        )}
        <label className="mt-4 block">
          <span className="mb-1 block text-xs text-stone">Internal case notes</span>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input-base"
          />
        </label>
        <div className="mt-4">
          <Button
            disabled={busy}
            onClick={() =>
              run(
                () =>
                  updateMatterAction({
                    matterId: matter.id,
                    status,
                    mediationStatus,
                    ...(canOverride ? { assignedTo: assignedTo.trim() || null } : {}),
                    internalNotes: notes,
                  }),
                "Workflow and notes saved."
              )
            }
          >
            Save workflow
          </Button>
        </div>
      </div>

      {/* Partner limitation override */}
      {canOverride && (
        <div className="border border-hairline bg-surface p-6">
          <h2 className="font-serif text-xl text-chalk">Advocate limitation override</h2>
          <p className="mt-1 text-xs text-stone">
            Overrides computed limitation date with a mandatory recorded reason. Logged in append-only audit history.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs text-stone">Override expiry date</span>
              <Input
                type="date"
                value={overrideDate}
                onChange={(e) => setOverrideDate(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-stone">Recorded legal basis / reason *</span>
              <Input
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Cite Schedule article or order"
              />
            </label>
          </div>
          <div className="mt-4">
            <Button
              disabled={busy || !overrideDate || overrideReason.trim().length < 10}
              onClick={() =>
                run(
                  () =>
                    overrideLimitationAction({
                      matterId: matter.id,
                      overrideDate,
                      reason: overrideReason,
                    }),
                  "Limitation override recorded."
                )
              }
            >
              Apply override
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
