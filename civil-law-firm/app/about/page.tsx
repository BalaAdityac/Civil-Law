import type { Metadata } from "next";
import { FIRM_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "About",
  description: `Factual information about ${FIRM_CONFIG.name} and governance responsibilities.`,
};

export default function AboutPage() {
  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        <h1 className="font-serif text-4xl text-chalk sm:text-5xl">About</h1>
        <p className="mt-5 text-base leading-relaxed text-stone">
          {FIRM_CONFIG.name} is a civil litigation office based in {FIRM_CONFIG.city},{" "}
          {FIRM_CONFIG.state}, {FIRM_CONFIG.country}. This page presents basic factual information in accordance with Bar Council of India Rule 36.
        </p>

        <div className="mt-10 border border-hairline bg-surface p-8">
          <h2 className="font-serif text-2xl text-chalk">Operational accountability</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="border-b border-hairline pb-4">
              <dt className="text-xs text-stone">Intake triage owner</dt>
              <dd className="mt-1 text-chalk">{FIRM_CONFIG.owners.intakeTriage}</dd>
            </div>
            <div className="border-b border-hairline pb-4">
              <dt className="text-xs text-stone">Conflict clearance owner</dt>
              <dd className="mt-1 text-chalk">{FIRM_CONFIG.owners.conflictClearance}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone">Limitation dates owner</dt>
              <dd className="mt-1 text-chalk">{FIRM_CONFIG.owners.limitationDates}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
