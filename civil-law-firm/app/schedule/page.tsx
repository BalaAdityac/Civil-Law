import type { Metadata } from "next";
import SchedulerBoard from "@/components/scheduler/SchedulerBoard";
import { getAvailableScheduleAction } from "@/app/actions/booking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Consultation Scheduler",
  robots: { index: false, follow: false },
};

export default async function SchedulePage() {
  let initialDays: Awaited<ReturnType<typeof getAvailableScheduleAction>> = [];
  let backendNotice: string | null = null;

  try {
    initialDays = await getAvailableScheduleAction(14);
  } catch {
    backendNotice =
      "Scheduling database is not connected in this deployment yet. Configure Supabase environment variables (or set ALLOW_DEMO_MODE=true for preview environments with synthetic data).";
  }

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
          {backendNotice ? (
            <div role="alert" className="border border-chalk bg-surface p-8 text-sm text-chalk">
              {backendNotice}
            </div>
          ) : (
            <SchedulerBoard initialDays={initialDays} />
          )}
        </div>
      </div>
    </section>
  );
}