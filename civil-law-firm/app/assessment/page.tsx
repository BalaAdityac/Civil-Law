import AssessmentForm from "@/components/assessment/AssessmentForm";

export default function AssessmentPage() {
  return (
    <section className="bg-ink py-20 lg:py-28">
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">
          Case Assessment Portal
        </p>
        <h1 className="mt-3 font-serif text-4xl text-chalk sm:text-5xl">
          Submit your matter for review.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone">
          All submissions are subject to conflict-of-interest screening prior
          to counsel assignment. Provide accurate dates — statute of
          limitations exposure is calculated automatically.
        </p>

        <div className="mt-14">
          <AssessmentForm />
        </div>
      </div>
    </section>
  );
}