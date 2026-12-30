import type { Metadata } from "next";
import SchedulerBoard from "@/components/scheduler/SchedulerBoard";
import { getAvailableScheduleAction } from "@/app/actions/booking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Consultation Scheduler",
  robots: { index: false, follow: false },
};

export default async function SchedulePage() {
  const initialDays = await getAvailableScheduleAction(14);

  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-5xl px-6 lg:px-10">
        <h1 className="font-serif text-4xl text-chalk sm:text-5xl">
          Consultation Scheduler
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone">
          Request an available time slot. Slots are stored in UTC and held pending manual conflict-of-interest clearance. No substantive legal advice is provided prior to conflict clearance and formal engagement.
        </p>

        <div className="mt-10">
          <SchedulerBoard initialDays={initialDays} />
        </div>
      </div>
    </section>
  );
}