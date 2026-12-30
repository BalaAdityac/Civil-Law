import type { Metadata } from "next";
import AssessmentForm from "@/components/assessment/AssessmentForm";

export const metadata: Metadata = {
  title: "Case Assessment Portal",
  robots: { index: false, follow: false },
};

export default function AssessmentPage() {
  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        <h1 className="font-serif text-4xl text-chalk sm:text-5xl">
          Case Assessment Portal
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone">
          Submitting factual details initiates preliminary intake triage and conflict-of-interest screening. Submitting this form creates no advocate-client relationship.
        </p>

        <div className="mt-10">
          <AssessmentForm />
        </div>
      </div>
    </section>
  );
}