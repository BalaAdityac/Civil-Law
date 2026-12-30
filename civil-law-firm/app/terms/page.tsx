import type { Metadata } from "next";
import { FIRM_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms and Legal Disclaimer",
  description: "Terms of use and legal disclaimer under Bar Council of India Rule 36.",
};

export default function TermsPage() {
  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-4xl space-y-6 px-6 lg:px-10">
        <h1 className="font-serif text-4xl text-chalk sm:text-5xl">
          Terms and Legal Disclaimer
        </h1>
        <p className="text-xs text-stone">
          Draft — NEEDS_COUNSEL_SIGN_OFF before production launch.
        </p>
        <div className="space-y-5 border border-hairline bg-surface p-8 text-sm leading-relaxed text-stone">
          <p>
            This website is maintained by {FIRM_CONFIG.name} solely to provide basic factual information requested by visitors of their own accord, in compliance with Bar Council of India Rule 36.
          </p>
          <p>
            Nothing on this website constitutes legal advice, solicitation, or advertisement. Automated limitation calculations or mediation notices displayed in internal tooling are subject to independent verification by an enrolled advocate.
          </p>
          <p>
            Submitting the Case Assessment Portal form or requesting a consultation slot does not create an advocate-client relationship, nor does it obligate the office to accept representation or preserve deadlines on your behalf.
          </p>
        </div>
      </div>
    </section>
  );
}
