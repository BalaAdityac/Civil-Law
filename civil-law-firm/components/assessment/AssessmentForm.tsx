"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import FormProgressBar from "./FormProgressBar";
import PartyDetailsStep from "./steps/PartyDetailsStep";
import ConflictCheckStep from "./steps/ConflictCheckStep";
import DisputeTimelineStep from "./steps/DisputeTimelineStep";
import DamagesEstimationStep from "./steps/DamagesEstimationStep";
import type { CivilCaseIntake } from "@/lib/types";

const STEPS = ["Party Details", "Conflict Check", "Timeline", "Damages"];

const INITIAL_STATE: CivilCaseIntake = {
  party: {
    fullName: "",
    organization: "",
    email: "",
    phone: "",
    caseCategory: "",
  },
  conflictCheck: {
    opposingPartyName: "",
    opposingOrganization: "",
    relatedCaseNumber: "",
    hasPriorRelationship: false,
    disclosureNotes: "",
  },
  timeline: [],
  damages: {
    estimatedAmount: 0,
    currency: "USD",
    damagesType: "unspecified",
    incidentDate: "",
    statuteLimitYears: 2,
  },
};

export default function AssessmentForm() {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState<CivilCaseIntake>(INITIAL_STATE);

  const isLastStep = step === STEPS.length - 1;

  // Validation function to dynamically check fields before advancing
  const isStepValid = () => {
    switch (step) {
      case 0:
        return formData.party.fullName.trim() !== "";
      case 1:
        return formData.conflictCheck.opposingPartyName.trim() !== "";
      case 2:
        // Automatically valid if timeline components manage internal array mapping
        return true; 
      case 3:
        return formData.damages.estimatedAmount > 0;
      default:
        return false;
    }
  };

  const next = () => {
    if (isStepValid()) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = () => {
    if (!isStepValid()) return;
    console.log("Case intake submitted:", formData);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="flex flex-col items-center gap-4 rounded-sm border border-hairline bg-surface px-8 py-20 text-center"
      >
        <CheckCircle2 className="h-10 w-10 text-chalk" strokeWidth={1.25} />
        <h2 className="font-serif text-2xl text-chalk">
          Assessment Submitted
        </h2>
        <p className="max-w-sm text-sm leading-relaxed text-stone">
          Your matter has entered conflict-check review. Counsel will
          respond within one business day regarding next steps.
        </p>
      </motion.div>
    );
  }

  const isValid = isStepValid();

  return (
    <div className="rounded-sm border border-hairline bg-surface p-6 sm:p-10">
      <FormProgressBar steps={STEPS} currentStep={step} />

      <div className="mt-12 min-h-[360px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            {step === 0 && (
              (() => {
                const Component = PartyDetailsStep as any;
                return (
                  <Component
                    data={formData.party}
                    onChange={(party: any) => setFormData({ ...formData, party })}
                  />
                );
              })()
            )}
            {step === 1 && (
              (() => {
                const Component = ConflictCheckStep as any;
                return (
                  <Component
                    data={formData.conflictCheck}
                    onChange={(conflictCheck: any) =>
                      setFormData({ ...formData, conflictCheck })
                    }
                  />
                );
              })()
            )}
            {step === 2 && (
              (() => {
                const Component = DisputeTimelineStep as any;
                return (
                  <Component
                    data={formData.timeline}
                    onChange={(timeline: any) =>
                      setFormData({ ...formData, timeline })
                    }
                  />
                );
              })()
            )}
            {step === 3 && (
              (() => {
                const Component = DamagesEstimationStep as any;
                return (
                  <Component
                    data={formData.damages}
                    onChange={(damages: any) =>
                      setFormData({ ...formData, damages })
                    }
                  />
                );
              })()
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-10 flex items-center justify-between border-t border-hairline pt-6">
        <button
          type="button"
          onClick={back}
          disabled={step === 0}
          className="flex items-center gap-2 text-sm font-medium text-stone transition-colors duration-700 ease-out hover:text-chalk disabled:opacity-30 disabled:hover:text-stone"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {isLastStep ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!isValid}
            className="rounded-sm bg-cta px-8 py-3 text-sm font-semibold text-cta-foreground transition-all duration-700 ease-out hover:opacity-90 disabled:opacity-30 disabled:pointer-events-none"
          >
            Submit Assessment
          </button>
        ) : (
          <button
            type="button"
            onClick={next}
            disabled={!isValid}
            className="flex items-center gap-2 rounded-sm bg-cta px-8 py-3 text-sm font-semibold text-cta-foreground transition-all duration-700 ease-out hover:opacity-90 disabled:opacity-30 disabled:pointer-events-none"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}