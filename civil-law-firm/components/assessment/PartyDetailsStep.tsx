"use client";

import type { PartyDetails, CaseCategory } from "@/lib/types";

interface Props {
  data: PartyDetails;
  onChange: (data: PartyDetails) => void;
}

const CATEGORIES: { value: CaseCategory; label: string }[] = [
  { value: "contractual", label: "Contractual Disputes" },
  { value: "property", label: "Property & Land Tenure" },
  { value: "tort", label: "Torts & Liability" },
  { value: "corporate", label: "Corporate & Commercial" },
];

export default function PartyDetailsStep({ data, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-chalk">Party Details</h2>
        <p className="mt-1 text-sm text-stone">
          Basic information for the initiating party.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Full Name">
          <input
            value={data.fullName}
            onChange={(e) => onChange({ ...data, fullName: e.target.value })}
            className="input-base"
            placeholder="Jonathan Cross"
          />
        </Field>
        <Field label="Organization (optional)">
          <input
            value={data.organization ?? ""}
            onChange={(e) =>
              onChange({ ...data, organization: e.target.value })
            }
            className="input-base"
            placeholder="Cross Holdings LLC"
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            value={data.email}
            onChange={(e) => onChange({ ...data, email: e.target.value })}
            className="input-base"
            placeholder="you@company.com"
          />
        </Field>
        <Field label="Phone">
          <input
            type="tel"
            value={data.phone}
            onChange={(e) => onChange({ ...data, phone: e.target.value })}
            className="input-base"
            placeholder="+1 (555) 000-0000"
          />
        </Field>
      </div>

      <Field label="Case Category">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => onChange({ ...data, caseCategory: cat.value })}
              className={`rounded-sm border px-4 py-3 text-left text-xs font-medium transition-all duration-700 ease-out ${
                data.caseCategory === cat.value
                  ? "border-white bg-white text-black"
                  : "border-hairline text-stone hover:border-chalk hover:text-chalk"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </Field>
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