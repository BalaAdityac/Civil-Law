"use client";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import type { PracticeArea } from "@/lib/types";

export interface PartyFormState {
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  preferredTimezone: string;
  practiceArea: PracticeArea;
  claimType: string;
  matterSummary: string;
  pecuniaryJurisdictionNote: string;
  territorialJurisdictionNote: string;
}

interface Props {
  data: PartyFormState;
  onChange: (next: PartyFormState) => void;
  errors: Record<string, string>;
}

export default function PartyDetailsStep({ data, onChange, errors }: Props) {
  const update = <K extends keyof PartyFormState>(key: K, value: PartyFormState[K]) =>
    onChange({ ...data, [key]: value });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-chalk">Party and matter details</h2>
        <p className="mt-1 text-sm text-stone">
          Provide factual identification and dispute category. Submitting this form does not create an advocate-client relationship.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Full legal name *</span>
          <Input
            name="fullName"
            value={data.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            placeholder="Individual or authorised representative"
            aria-invalid={Boolean(errors.fullName)}
          />
          {errors.fullName && <span className="mt-1 block text-xs text-chalk">{errors.fullName}</span>}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Entity / organisation (optional)</span>
          <Input
            name="organization"
            value={data.organization}
            onChange={(e) => update("organization", e.target.value)}
            placeholder="Company, LLP, or trust name"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Email address *</span>
          <Input
            name="email"
            type="email"
            value={data.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="name@example.com"
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <span className="mt-1 block text-xs text-chalk">{errors.email}</span>}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Phone number *</span>
          <Input
            name="phone"
            type="tel"
            value={data.phone}
            onChange={(e) => update("phone", e.target.value)}
            placeholder="+91 98XXX XXXXX"
            aria-invalid={Boolean(errors.phone)}
          />
          {errors.phone && <span className="mt-1 block text-xs text-chalk">{errors.phone}</span>}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Practice area *</span>
          <Select
            name="practiceArea"
            value={data.practiceArea}
            onChange={(e) => update("practiceArea", e.target.value as PracticeArea)}
          >
            <option value="contractual">Contractual Disputes</option>
            <option value="property">Property and Land Tenure</option>
            <option value="tort">Torts and Compensation</option>
            <option value="corporate">Corporate Litigation</option>
          </Select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Claim type *</span>
          <Input
            name="claimType"
            value={data.claimType}
            onChange={(e) => update("claimType", e.target.value)}
            placeholder="e.g., Breach of supply contract"
            aria-invalid={Boolean(errors.claimType)}
          />
          {errors.claimType && <span className="mt-1 block text-xs text-chalk">{errors.claimType}</span>}
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm text-chalk">Brief factual summary *</span>
        <textarea
          name="matterSummary"
          rows={4}
          value={data.matterSummary}
          onChange={(e) => update("matterSummary", e.target.value)}
          placeholder="Summarise the dispute factually. Avoid sending confidential trade secrets until conflict clearance is confirmed."
          className="input-base"
          aria-invalid={Boolean(errors.matterSummary)}
        />
        {errors.matterSummary && (
          <span className="mt-1 block text-xs text-chalk">{errors.matterSummary}</span>
        )}
      </label>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm text-stone">Territorial jurisdiction note (optional)</span>
          <Input
            name="territorialJurisdictionNote"
            value={data.territorialJurisdictionNote}
            onChange={(e) => update("territorialJurisdictionNote", e.target.value)}
            placeholder="City, district, or contract venue clause"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-stone">Pecuniary jurisdiction note (optional)</span>
          <Input
            name="pecuniaryJurisdictionNote"
            value={data.pecuniaryJurisdictionNote}
            onChange={(e) => update("pecuniaryJurisdictionNote", e.target.value)}
            placeholder="Court forum if already identified"
          />
        </label>
      </div>
    </div>
  );
}