import SchedulerBoard from "@/components/scheduler/SchedulerBoard";

export default function SchedulePage() {
  return (
    <section className="bg-ink py-20 lg:py-28">
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">
          Secure Consultation Scheduler
        </p>
        <h1 className="mt-3 font-serif text-4xl text-chalk sm:text-5xl">
          Reserve time with counsel.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone">
          Select an available slot below. Confirmed consultations receive a
          secure calendar invite and pre-consultation intake summary.
        </p>

        <div className="mt-14">
          <SchedulerBoard />
        </div>
      </div>
    </section>
  );
}