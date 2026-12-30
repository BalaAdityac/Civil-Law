import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FIRM_CONFIG } from "@/lib/config";

export default function Hero() {
  return (
    <section className="border-b border-hairline bg-ink">
      <div className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-32">
        <h1 className="max-w-3xl font-serif text-4xl leading-[1.1] tracking-tight text-chalk sm:text-5xl lg:text-6xl">
          Civil litigation and advisory information.
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-stone">
          {FIRM_CONFIG.name} provides factual information regarding civil practice in{" "}
          {FIRM_CONFIG.city}, {FIRM_CONFIG.country}, across contractual disputes,
          property and land tenure, torts and compensation, and corporate litigation.
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/assessment"
            className="inline-flex items-center justify-center gap-2 bg-cta px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-chalk/90"
          >
            Open Case Assessment Portal
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <Link
            href="/schedule"
            className="inline-flex items-center justify-center border border-hairline px-6 py-3 text-sm font-medium text-chalk transition-colors hover:border-chalk hover:bg-surface"
          >
            View Consultation Schedule
          </Link>
        </div>

        <p className="mt-10 max-w-2xl border-t border-hairline pt-6 text-xs leading-relaxed text-stone">
          Notice: This website contains basic factual information only, in accordance with Bar Council of India Rule 36. Submitting an assessment or holding a consultation slot does not create an advocate-client relationship.
        </p>
      </div>
    </section>
  );
}