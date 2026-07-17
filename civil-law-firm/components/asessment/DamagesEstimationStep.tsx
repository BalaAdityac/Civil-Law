"use client";

import { getStatuteDrift } from "@/lib/statute";
import type { DamagesEstimation } from "@/lib/types";

interface Props {
  data: DamagesEstimation;
  onChange: (data: DamagesEstimation) => void;
}

const DAMAGE_TYPES: { value: DamagesEstimation["damagesType"]; label: string }[] = [
  { value: "economic", label: "Economic" },
  { value: "non-economic", label: "Non-Economic" },
  { value: "punitive", label: "Punitive" },
  { value: "property", label: "Property" },
  { value: "unspecified", label: "Unspecified" },
];

export default function DamagesEstimationStep({ data, onChange }: Props) {
  const drift =
    data.incidentDate && data.statuteLimitYears
      ? getStatuteDrift(data.incidentDate, data.statuteLimitYears)
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-chalk">Damages Estimation</h2>
        <p className="mt-1 text-sm text-stone">
          Preliminary figures — final valuation occurs during counsel review.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Estimated Damages (USD)">
          <input
            type="number"
            min={0}
            value={data.estimatedAmount || ""}
            onChange={(e) =>
              onChange({ ...data, estimatedAmount: Number(e.target.value) })
            }
            className="input-base"
            placeholder="250000"
          />
        </Field>

        <Field label="Damages Type">
          <select
            value={data.damagesType}
            onChange={(e) =>
              onChange({
                ...data,
                damagesType: e.target.value as DamagesEstimation["damagesType"],
              })
            }
            className="input-base"
          >
            {DAMAGE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Date of Incident">
          <input
            type="date"
            value={data.incidentDate}
            onChange={(e) => onChange({ ...data, incidentDate: e.target.value })}
            className="input-base"
          />
        </Field>

        <Field label="Applicable Statute of Limitations (years)">
          <input
            type="number"
            min={1}
            max={30}
            value={data.statuteLimitYears || ""}
            onChange={(e) =>
              onChange({ ...data, statuteLimitYears: Number(e.target.value) })
            }
            className="input-base"
            placeholder="2"
          />
        </Field>
      </div>

      {drift && (
        <div className="rounded-sm border border-hairline bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone">
            Statute of Limitations Drift
          </p>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-8 gap-y-2">
            <div>
              <p className="font-serif text-2xl text-chalk">
                {drift.daysRemaining >= 0 ? drift.daysRemaining : 0}
              </p>
              <p className="text-xs text-stone">Days Remaining</p>
            </div>
            <div>
              <p className="font-serif text-2xl text-chalk">
                {drift.expiryDate.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </p>
              <p className="text-xs text-stone">Estimated Expiry</p>
            </div>
            <div>
              <p
                className={`font-serif text-2xl capitalize ${
                  drift.priority === "critical"
                    ? "text-white"
                    : "text-chalk"
                }`}
              >
                {drift.priority}
              </p>
              <p className="text-xs text-stone">Filing Priority</p>
            </div>
          </div>
        </div>
      )}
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