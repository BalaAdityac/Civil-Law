"use client";

import { AlertTriangle } from "lucide-react";
import type { ConflictCheckResult } from "@/lib/types";

interface Props {
  data: ConflictCheckResult;
  onChange: (data: ConflictCheckResult) => void;
}

export default function ConflictCheckStep({ data, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-chalk">
          Opposing Party &amp; Conflict Check
        </h2>
        <p className="mt-1 text-sm text-stone">
          Required for internal conflict-of-interest screening prior to
          counsel assignment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Opposing Party Name">
          <input
            value={data.opposingPartyName}
            onChange={(e) =>
              onChange({ ...data, opposingPartyName: e.target.value })
            }
            className="input-base"
            placeholder="Meridian Capital Group"
          />
        </Field>
        <Field label="Opposing Organization (optional)">
          <input
            value={data.opposingOrganization ?? ""}
            onChange={(e) =>
              onChange({ ...data, opposingOrganization: e.target.value })
            }
            className="input-base"
            placeholder="If applicable"
          />
        </Field>
        <Field label="Related Case Number (optional)">
          <input
            value={data.relatedCaseNumber ?? ""}
            onChange={(e) =>
              onChange({ ...data, relatedCaseNumber: e.target.value })
            }
            className="input-base"
            placeholder="e.g. CV-2024-0192"
          />
        </Field>
      </div>

      <label className="flex items-start gap-3 rounded-sm border border-hairline bg-surface p-4">
        <input
          type="checkbox"
          checked={data.hasPriorRelationship}
          onChange={(e) =>
            onChange({ ...data, hasPriorRelationship: e.target.checked })
          }
          className="mt-0.5 h-4 w-4 accent-white"
        />
        <span className="text-sm text-stone">
          I or my organization have a prior business, legal, or personal
          relationship with the opposing party.
        </span>
      </label>

      {data.hasPriorRelationship && (
        <Field label="Disclosure Notes">
          <textarea
            value={data.disclosureNotes ?? ""}
            onChange={(e) =>
              onChange({ ...data, disclosureNotes: e.target.value })
            }
            rows={4}
            className="input-base resize-none"
            placeholder="Describe the nature of the relationship..."
          />
        </Field>
      )}

      <div className="flex items-start gap-3 rounded-sm border border-hairline p-4">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-stone" strokeWidth={1.5} />
        <p className="text-xs leading-relaxed text-stone">
          Submitting this form does not establish attorney-client privilege.
          Conflict screening will be completed before any substantive case
          details are reviewed by counsel.
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-stone">
        {label}
      </span>
      {children}
    </label>
  );
}