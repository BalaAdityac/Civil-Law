"use client";

import { Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import type { PartyRole } from "@/lib/types";

export interface AdditionalPartyEntry {
  role: PartyRole;
  fullName: string;
  organization: string;
  notes: string;
}

export interface ConflictFormState {
  opposingPartyName: string;
  opposingOrganization: string;
  additionalParties: AdditionalPartyEntry[];
  hasPriorRelationship: boolean;
  disclosureNotes: string;
}

interface Props {
  data: ConflictFormState;
  onChange: (next: ConflictFormState) => void;
  errors: Record<string, string>;
}

export default function ConflictCheckStep({ data, onChange, errors }: Props) {
  const addParty = () => {
    onChange({
      ...data,
      additionalParties: [
        ...data.additionalParties,
        { role: "director", fullName: "", organization: "", notes: "" },
      ],
    });
  };

  const updateParty = (index: number, patch: Partial<AdditionalPartyEntry>) => {
    const next = data.additionalParties.map((entry, idx) =>
      idx === index ? { ...entry, ...patch } : entry
    );
    onChange({ ...data, additionalParties: next });
  };

  const removeParty = (index: number) => {
    onChange({
      ...data,
      additionalParties: data.additionalParties.filter((_, idx) => idx !== index),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-chalk">Conflict screening parties</h2>
        <p className="mt-1 text-sm text-stone">
          List the opposing party and any aliases, directors, or related entities so screening runs across all linked names. Manual clearance by an advocate is always required before substantive consultation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Primary opposing party *</span>
          <Input
            name="opposingPartyName"
            value={data.opposingPartyName}
            onChange={(e) => onChange({ ...data, opposingPartyName: e.target.value })}
            placeholder="Full legal name of counterparty"
            aria-invalid={Boolean(errors.opposingPartyName)}
          />
          {errors.opposingPartyName && (
            <span className="mt-1 block text-xs text-chalk">{errors.opposingPartyName}</span>
          )}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-stone">Opposing organisation / parent (optional)</span>
          <Input
            name="opposingOrganization"
            value={data.opposingOrganization}
            onChange={(e) => onChange({ ...data, opposingOrganization: e.target.value })}
            placeholder="Parent group or registered entity"
          />
        </label>
      </div>

      <div className="space-y-4 border-t border-hairline pt-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-medium text-chalk">
            Aliases, directors, and related entities
          </h3>
          <Button variant="secondary" onClick={addParty} className="px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            Add party
          </Button>
        </div>

        {data.additionalParties.length === 0 ? (
          <p className="text-sm text-stone">
            No additional parties added yet. Add directors, trading aliases, or subsidiaries if known.
          </p>
        ) : (
          <div className="space-y-3">
            {data.additionalParties.map((entry, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 border border-hairline bg-ink p-4 sm:grid-cols-12"
              >
                <div className="sm:col-span-3">
                  <Select
                    aria-label="Party role"
                    value={entry.role}
                    onChange={(e) => updateParty(idx, { role: e.target.value as PartyRole })}
                  >
                    <option value="opposing">Opposing party</option>
                    <option value="director">Director / partner</option>
                    <option value="alias">Alias / former name</option>
                    <option value="related_entity">Related entity</option>
                  </Select>
                </div>
                <div className="sm:col-span-4">
                  <Input
                    aria-label="Party full name"
                    value={entry.fullName}
                    onChange={(e) => updateParty(idx, { fullName: e.target.value })}
                    placeholder="Full name"
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    aria-label="Party organisation"
                    value={entry.organization}
                    onChange={(e) => updateParty(idx, { organization: e.target.value })}
                    placeholder="Organisation (optional)"
                  />
                </div>
                <div className="flex items-center justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeParty(idx)}
                    aria-label="Remove party"
                    className="p-2 text-stone hover:text-chalk"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-hairline pt-6">
        <label className="flex items-start gap-3 text-sm text-chalk">
          <input
            type="checkbox"
            checked={data.hasPriorRelationship}
            onChange={(e) => onChange({ ...data, hasPriorRelationship: e.target.checked })}
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>
            To my knowledge, a party named above has previously communicated with or engaged this office.
          </span>
        </label>

        {data.hasPriorRelationship && (
          <label className="block">
            <span className="mb-1.5 block text-sm text-stone">Disclosure notes (optional)</span>
            <Input
              value={data.disclosureNotes}
              onChange={(e) => onChange({ ...data, disclosureNotes: e.target.value })}
              placeholder="Reference number or general context only"
            />
          </label>
        )}
      </div>
    </div>
  );
}