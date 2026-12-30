import type { Metadata } from "next";
import { FIRM_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "Advocates",
  description: "Basic factual particulars of enrolled advocates.",
};

export default function AdvocatesPage() {
  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-5xl px-6 lg:px-10">
        <h1 className="font-serif text-4xl text-chalk sm:text-5xl">Advocates</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone">
          Factual roster displaying name, Bar Council enrolment number, and qualifications. Replace placeholder entries with verified Bar Council particulars before production launch.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-px border border-hairline bg-hairline md:grid-cols-2">
          {FIRM_CONFIG.advocates.map((adv) => (
            <div key={adv.id} className="bg-surface p-8">
              <p className="text-xs text-stone">{adv.role}</p>
              <h2 className="mt-1 font-serif text-2xl text-chalk">{adv.name}</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-stone">Enrolment number</dt>
                  <dd className="mt-0.5 font-mono text-chalk">{adv.enrolmentNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-stone">Qualifications</dt>
                  <dd className="mt-0.5 text-chalk">{adv.qualifications}</dd>
                </div>
                <div>
                  <dt className="text-xs text-stone">Areas of practice</dt>
                  <dd className="mt-0.5 text-stone">{adv.practiceAreas.join(", ")}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
