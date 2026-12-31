"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import TurnstileWidget from "@/components/security/TurnstileWidget";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_BYTES } from "@/lib/config";
import { formatPaiseToINR } from "@/lib/types";

export interface DocumentDraftItem {
  originalFilename: string;
  mimeType: (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];
  sizeBytes: number;
}

export interface DamagesFormState {
  principalRupees: string;
  interestRupees: string;
  consequentialLossRupees: string;
  costsRupees: string;
  consentIntakeProcessing: boolean;
  consentConflictScreening: boolean;
  consentDocumentStorage: boolean;
  noAdvocateClientRelationshipAck: boolean;
  turnstileToken?: string;
  websiteHoneypot: string;
}

interface Props {
  data: DamagesFormState;
  documents: DocumentDraftItem[];
  onChange: (next: DamagesFormState) => void;
  onDocumentsChange: (next: DocumentDraftItem[]) => void;
  errors: Record<string, string>;
  turnstileResetKey?: number;
}

export function rupeesStringToPaise(val: string): number {
  const cleaned = val.replace(/,/g, "").trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const paise = Math.round(num * 100);
  if (!Number.isSafeInteger(paise)) return 0;
  return paise;
}

export default function DamagesEstimationStep({
  data,
  documents,
  onChange,
  onDocumentsChange,
  errors,
  turnstileResetKey = 0,
}: Props) {
  const [fileWarning, setFileWarning] = useState<string | null>(null);

  const totalPaise =
    rupeesStringToPaise(data.principalRupees) +
    rupeesStringToPaise(data.interestRupees) +
    rupeesStringToPaise(data.consequentialLossRupees) +
    rupeesStringToPaise(data.costsRupees);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const accepted: DocumentDraftItem[] = [];
    const rejected: string[] = [];

    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        rejected.push(`${file.name} exceeds 10 MB limit`);
      } else if (!(ALLOWED_UPLOAD_MIME_TYPES as readonly string[]).includes(file.type)) {
        rejected.push(`${file.name} has an unsupported file type`);
      } else {
        accepted.push({
          originalFilename: file.name,
          mimeType: file.type as DocumentDraftItem["mimeType"],
          sizeBytes: file.size,
        });
      }
    }

    if (documents.length + accepted.length > 5) {
      rejected.push("Maximum 5 files can be attached per assessment");
    }

    setFileWarning(rejected.length > 0 ? rejected.join(". ") : null);
    onDocumentsChange([...documents, ...accepted].slice(0, 5));
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-chalk">Estimated claim value and consent</h2>
        <p className="mt-1 text-sm text-stone">
          Enter estimated figures in INR. All monetary values are stored strictly as integer paise on the server to prevent rounding drift.
        </p>
      </div>

      {/* Honeypot anti-bot field (hidden from assistive tech and humans) */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={data.websiteHoneypot}
            onChange={(e) => onChange({ ...data, websiteHoneypot: e.target.value })}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Principal amount (INR)</span>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={data.principalRupees}
            onChange={(e) => onChange({ ...data, principalRupees: e.target.value })}
            placeholder="0"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Interest claimed (INR)</span>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={data.interestRupees}
            onChange={(e) => onChange({ ...data, interestRupees: e.target.value })}
            placeholder="0"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Consequential loss (INR)</span>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={data.consequentialLossRupees}
            onChange={(e) =>
              onChange({ ...data, consequentialLossRupees: e.target.value })
            }
            placeholder="0"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">Legal costs estimate (INR)</span>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={data.costsRupees}
            onChange={(e) => onChange({ ...data, costsRupees: e.target.value })}
            placeholder="0"
          />
        </label>
      </div>

      <div className="flex items-center justify-between border border-hairline bg-ink px-5 py-4">
        <span className="text-sm text-stone">Estimated total exposure</span>
        <span className="font-serif text-2xl text-chalk">{formatPaiseToINR(totalPaise)}</span>
      </div>

      <div className="space-y-3 border-t border-hairline pt-6">
        <label className="block">
          <span className="mb-1.5 block text-sm text-chalk">
            Supporting document metadata (optional, PDF/DOCX/PNG/JPG/TXT, max 10 MB)
          </span>
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.docx,.txt"
            onChange={handleFileChange}
            className="block w-full border border-hairline bg-ink px-4 py-3 text-sm text-stone file:mr-4 file:border-0 file:bg-cta file:px-3 file:py-1 file:text-xs file:font-medium file:text-ink"
          />
          <span className="mt-1.5 block text-xs text-stone">
            Binary uploads move to private, malware-scanned Supabase Storage with expiring signed URLs once production storage is connected.
          </span>
        </label>

        {fileWarning && (
          <p role="alert" className="border border-chalk bg-ink px-3 py-2 text-xs text-chalk">
            {fileWarning}
          </p>
        )}

        {documents.length > 0 && (
          <ul className="space-y-1 text-xs text-chalk">
            {documents.map((d, i) => (
              <li key={`${d.originalFilename}-${i}`} className="flex items-center justify-between border border-hairline bg-ink px-3 py-2">
                <span className="truncate">{d.originalFilename}</span>
                <button
                  type="button"
                  className="ml-3 text-stone hover:text-chalk"
                  onClick={() => onDocumentsChange(documents.filter((_, idx) => idx !== i))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-hairline pt-6">
        <h3 className="text-sm font-medium text-chalk">Notices and itemised consent (DPDP Act readiness)</h3>

        <label className="flex items-start gap-3 text-sm text-chalk">
          <input
            type="checkbox"
            checked={data.consentIntakeProcessing}
            onChange={(e) =>
              onChange({ ...data, consentIntakeProcessing: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>I consent to processing these details for preliminary intake triage. *</span>
        </label>
        {errors.consentIntakeProcessing && (
          <p className="text-xs text-chalk">{errors.consentIntakeProcessing}</p>
        )}

        <label className="flex items-start gap-3 text-sm text-chalk">
          <input
            type="checkbox"
            checked={data.consentConflictScreening}
            onChange={(e) =>
              onChange({ ...data, consentConflictScreening: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>I consent to screening named parties for potential conflicts of interest. *</span>
        </label>
        {errors.consentConflictScreening && (
          <p className="text-xs text-chalk">{errors.consentConflictScreening}</p>
        )}

        <label className="flex items-start gap-3 text-sm text-stone">
          <input
            type="checkbox"
            checked={data.consentDocumentStorage}
            onChange={(e) =>
              onChange({ ...data, consentDocumentStorage: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>I consent to storing attached document metadata/files in private encrypted storage if provided.</span>
        </label>

        <label className="flex items-start gap-3 border border-hairline bg-ink p-4 text-sm text-chalk">
          <input
            type="checkbox"
            checked={data.noAdvocateClientRelationshipAck}
            onChange={(e) =>
              onChange({ ...data, noAdvocateClientRelationshipAck: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>
            I acknowledge that submitting this form does not create an advocate-client relationship or obligate the office to accept the matter. *
          </span>
        </label>
        {errors.noAdvocateClientRelationshipAck && (
          <p className="text-xs text-chalk">{errors.noAdvocateClientRelationshipAck}</p>
        )}
      </div>

      <TurnstileWidget
        onToken={(token) => onChange({ ...data, turnstileToken: token })}
        resetKey={turnstileResetKey}
      />
    </div>
  );
}