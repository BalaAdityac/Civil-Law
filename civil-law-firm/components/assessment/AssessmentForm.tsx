"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Save } from "lucide-react";
import FormProgressBar from "./FormProgressBar";
import PartyDetailsStep, { type PartyFormState } from "./steps/PartyDetailsStep";
import ConflictCheckStep, { type ConflictFormState } from "./steps/ConflictCheckStep";
import DisputeTimelineStep, { type TimelineFormState } from "./steps/DisputeTimelineStep";
import DamagesEstimationStep, {
  rupeesStringToPaise,
  type DamagesFormState,
  type DocumentDraftItem,
} from "./steps/DamagesEstimationStep";
import Button from "@/components/ui/Button";
import {
  conflictCheckStepSchema,
  damagesStepSchema,
  partyDetailsStepSchema,
  timelineStepSchema,
} from "@/lib/schemas";
import { submitCaseAssessment } from "@/app/actions/intake";

const STEPS = ["Parties", "Conflict Check", "Timeline", "Damages & Consent"];
const DRAFT_KEY = "civil-law-intake-draft-v1";

function subscribeDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function hasSavedDraftClient(): boolean {
  try {
    return Boolean(window.localStorage.getItem(DRAFT_KEY));
  } catch {
    return false;
  }
}

const INITIAL_PARTY: PartyFormState = {
  fullName: "",
  organization: "",
  email: "",
  phone: "",
  preferredTimezone: "Asia/Kolkata",
  practiceArea: "contractual",
  claimType: "",
  matterSummary: "",
  pecuniaryJurisdictionNote: "",
  territorialJurisdictionNote: "",
};

const INITIAL_CONFLICT: ConflictFormState = {
  opposingPartyName: "",
  opposingOrganization: "",
  additionalParties: [],
  hasPriorRelationship: false,
  disclosureNotes: "",
};

const INITIAL_TIMELINE: TimelineFormState = {
  events: [
    {
      eventType: "cause_of_action",
      eventDate: "",
      isDateUncertain: false,
      description: "",
    },
  ],
  commercialSuitCheck: false,
  urgentInterimReliefSought: false,
};

const INITIAL_DAMAGES: DamagesFormState = {
  principalRupees: "",
  interestRupees: "",
  consequentialLossRupees: "",
  costsRupees: "",
  consentIntakeProcessing: false,
  consentConflictScreening: false,
  consentDocumentStorage: false,
  noAdvocateClientRelationshipAck: false,
  turnstileToken: undefined,
  websiteHoneypot: "",
};

function fieldErrorsFromZod(
  issues: Array<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    const rowIdx = typeof issue.path[1] === "number" ? issue.path[1] + 1 : null;
    const prefix = rowIdx ? `Row ${rowIdx}: ` : "";
    if (!map[key]) map[key] = `${prefix}${issue.message}`;
  }
  return map;
}

export default function AssessmentForm() {
  const [step, setStep] = useState(0);
  const [party, setParty] = useState<PartyFormState>(INITIAL_PARTY);
  const [conflict, setConflict] = useState<ConflictFormState>(INITIAL_CONFLICT);
  const [timeline, setTimeline] = useState<TimelineFormState>(INITIAL_TIMELINE);
  const [damages, setDamages] = useState<DamagesFormState>(INITIAL_DAMAGES);
  const [documents, setDocuments] = useState<DocumentDraftItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [draftDismissed, setDraftDismissed] = useState(false);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    referenceNumber: string;
    conflictStatus: string;
    mediationRequired?: boolean;
  } | null>(null);

  const hasSavedDraft = useSyncExternalStore(
    subscribeDraft,
    hasSavedDraftClient,
    () => false
  );

  const resetAll = () => {
    setParty(INITIAL_PARTY);
    setConflict(INITIAL_CONFLICT);
    setTimeline(INITIAL_TIMELINE);
    setDamages(INITIAL_DAMAGES);
    setDocuments([]);
    setErrors({});
    setServerError(null);
    setStep(0);
    setResult(null);
  };

  const restoreDraft = () => {
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Record<string, unknown> | null;
      if (!parsed || typeof parsed !== "object") {
        setDraftNotice("Saved draft could not be read.");
        return;
      }
      if (parsed.party && typeof parsed.party === "object") {
        setParty({ ...INITIAL_PARTY, ...(parsed.party as Partial<PartyFormState>) });
      }
      if (parsed.conflict && typeof parsed.conflict === "object") {
        const c = parsed.conflict as Partial<ConflictFormState>;
        setConflict({
          ...INITIAL_CONFLICT,
          ...c,
          additionalParties: Array.isArray(c.additionalParties) ? c.additionalParties : [],
        });
      }
      if (parsed.timeline && typeof parsed.timeline === "object") {
        const t = parsed.timeline as Partial<TimelineFormState>;
        setTimeline({
          ...INITIAL_TIMELINE,
          ...t,
          events:
            Array.isArray(t.events) && t.events.length > 0
              ? t.events
              : INITIAL_TIMELINE.events,
        });
      }
      if (parsed.damages && typeof parsed.damages === "object") {
        setDamages({
          ...INITIAL_DAMAGES,
          ...(parsed.damages as Partial<DamagesFormState>),
          turnstileToken: undefined,
          websiteHoneypot: "",
        });
      }
      setDraftDismissed(true);
      setDraftNotice("Saved local draft restored.");
    } catch {
      setDraftNotice("Saved draft could not be read.");
    }
  };

  const saveDraft = () => {
    try {
      const { turnstileToken: _t, websiteHoneypot: _h, ...safeDamages } = damages;
      void _t;
      void _h;
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ party, conflict, timeline, damages: safeDamages })
      );
      setDraftNotice("Draft saved locally in this browser.");
    } catch {
      setDraftNotice("Could not save draft locally.");
    }
  };

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    resetAll();
    setDraftDismissed(true);
    setDraftNotice("Local draft cleared.");
  };

  const validateCurrentStep = (): boolean => {
    setErrors({});
    setServerError(null);

    if (step === 0) {
      const check = partyDetailsStepSchema.safeParse(party);
      if (!check.success) {
        setErrors(fieldErrorsFromZod(check.error.issues));
        return false;
      }
      return true;
    }
    if (step === 1) {
      const check = conflictCheckStepSchema.safeParse(conflict);
      if (!check.success) {
        setErrors(fieldErrorsFromZod(check.error.issues));
        return false;
      }
      return true;
    }
    if (step === 2) {
      const check = timelineStepSchema.safeParse(timeline);
      if (!check.success) {
        setErrors(fieldErrorsFromZod(check.error.issues));
        return false;
      }
      return true;
    }
    const damagesPayload = {
      principalPaise: rupeesStringToPaise(damages.principalRupees),
      interestPaise: rupeesStringToPaise(damages.interestRupees),
      consequentialLossPaise: rupeesStringToPaise(damages.consequentialLossRupees),
      costsPaise: rupeesStringToPaise(damages.costsRupees),
      consentIntakeProcessing: damages.consentIntakeProcessing,
      consentConflictScreening: damages.consentConflictScreening,
      consentDocumentStorage: damages.consentDocumentStorage,
      noAdvocateClientRelationshipAck: damages.noAdvocateClientRelationshipAck,
      turnstileToken: damages.turnstileToken,
      websiteHoneypot: damages.websiteHoneypot,
    };
    const check = damagesStepSchema.safeParse(damagesPayload);
    if (!check.success) {
      setErrors(fieldErrorsFromZod(check.error.issues));
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    }
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;
    setSubmitting(true);
    setServerError(null);

    const payload = {
      party,
      conflict,
      timeline,
      damages: {
        principalPaise: rupeesStringToPaise(damages.principalRupees),
        interestPaise: rupeesStringToPaise(damages.interestRupees),
        consequentialLossPaise: rupeesStringToPaise(damages.consequentialLossRupees),
        costsPaise: rupeesStringToPaise(damages.costsRupees),
        consentIntakeProcessing: damages.consentIntakeProcessing,
        consentConflictScreening: damages.consentConflictScreening,
        consentDocumentStorage: damages.consentDocumentStorage,
        noAdvocateClientRelationshipAck: damages.noAdvocateClientRelationshipAck,
        turnstileToken: damages.turnstileToken,
        websiteHoneypot: damages.websiteHoneypot,
      },
      documents,
    };

    const res = await submitCaseAssessment(payload);
    setSubmitting(false);

    if (!res.ok || !res.referenceNumber) {
      setServerError(res.error ?? "Submission failed. Please check your entries.");
      setTurnstileResetKey((k) => k + 1);
      return;
    }

    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }

    setResult({
      referenceNumber: res.referenceNumber,
      conflictStatus: res.conflictStatus ?? "pending",
      mediationRequired: res.mediationRequired,
    });
  };

  if (result) {
    return (
      <div className="border border-hairline bg-surface p-8 text-chalk sm:p-12">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-7 w-7 text-chalk" strokeWidth={1.5} />
          <h2 className="font-serif text-3xl text-chalk">Submission recorded</h2>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone">
          Your matter has been queued for manual conflict screening and limitation review. This confirmation does not establish an advocate-client relationship.
        </p>

        <dl className="mt-8 grid grid-cols-1 gap-4 border-y border-hairline py-6 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-stone">Reference number</dt>
            <dd className="mt-1 font-mono text-base text-chalk">{result.referenceNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone">Conflict screening status</dt>
            <dd className="mt-1 text-base text-chalk">
              {result.conflictStatus === "potential_match"
                ? "Manual review required"
                : "Pending advocate clearance"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-stone">Commercial mediation (s. 12A)</dt>
            <dd className="mt-1 text-base text-chalk">
              {result.mediationRequired ? "Flagged for review" : "Review if applicable"}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/schedule"
            className="inline-flex items-center justify-center bg-cta px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-chalk/90"
          >
            Request consultation slot
          </Link>
          <Button variant="secondary" onClick={resetAll}>
            Submit another matter
          </Button>
        </div>
      </div>
    );
  }

  const isLastStep = step === STEPS.length - 1;

  return (
    <div className="border border-hairline bg-surface p-6 sm:p-10">
      <div className="flex flex-col gap-5 border-b border-hairline pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <FormProgressBar
            steps={STEPS}
            currentStep={step}
            onStepSelect={(idx) => {
              setErrors({});
              setStep(idx);
            }}
          />
        </div>
        <div className="flex shrink-0 items-center justify-end gap-4 text-xs sm:pl-4">
          <button
            type="button"
            onClick={saveDraft}
            className="inline-flex items-center gap-1.5 text-stone hover:text-chalk"
          >
            <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
            Save draft
          </button>
          <button type="button" onClick={clearDraft} className="text-stone hover:text-chalk">
            Clear
          </button>
        </div>
      </div>

      {hasSavedDraft && !draftDismissed && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-hairline bg-ink px-4 py-3 text-xs text-stone">
          <span>A draft saved in this browser was found.</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={restoreDraft}
              className="inline-flex items-center gap-1.5 text-chalk underline-offset-4 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              Restore draft
            </button>
            <button
              type="button"
              onClick={() => setDraftDismissed(true)}
              className="text-stone hover:text-chalk"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {draftNotice && (
        <p className="mt-4 text-xs text-stone" role="status">
          {draftNotice}
        </p>
      )}

      {serverError && (
        <div
          role="alert"
          className="mt-6 border border-chalk bg-ink px-4 py-3 text-sm text-chalk"
        >
          {serverError}
        </div>
      )}

      <div className="mt-8 min-h-[340px]">
        {step === 0 && (
          <PartyDetailsStep
            data={party}
            onChange={(next) => {
              setParty(next);
              if (Object.keys(errors).length) setErrors({});
            }}
            errors={errors}
          />
        )}
        {step === 1 && (
          <ConflictCheckStep
            data={conflict}
            onChange={(next) => {
              setConflict(next);
              if (Object.keys(errors).length) setErrors({});
            }}
            errors={errors}
          />
        )}
        {step === 2 && (
          <DisputeTimelineStep
            data={timeline}
            onChange={(next) => {
              setTimeline(next);
              if (Object.keys(errors).length) setErrors({});
            }}
            errors={errors}
          />
        )}
        {step === 3 && (
          <DamagesEstimationStep
            data={damages}
            documents={documents}
            onChange={(next) => {
              setDamages(next);
              if (Object.keys(errors).length) setErrors({});
            }}
            onDocumentsChange={setDocuments}
            errors={errors}
            turnstileResetKey={turnstileResetKey}
          />
        )}
      </div>

      <div className="mt-10 flex items-center justify-between border-t border-hairline pt-6">
        <Button
          variant="ghost"
          onClick={() => {
            setErrors({});
            setStep((s) => Math.max(s - 1, 0));
          }}
          disabled={step === 0 || submitting}
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back
        </Button>

        {isLastStep ? (
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting..." : "Submit assessment"}
          </Button>
        ) : (
          <Button onClick={handleNext}>
            Continue
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        )}
      </div>
    </div>
  );
}