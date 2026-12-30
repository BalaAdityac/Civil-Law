import type { Metadata } from "next";
import Link from "next/link";
import { FIRM_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact details for ${FIRM_CONFIG.name}.`,
};

export default function ContactPage() {
  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        <h1 className="font-serif text-4xl text-chalk sm:text-5xl">Contact</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone">
          Sending an inquiry or email does not create an advocate-client relationship. Do not transmit confidential documents prior to conflict clearance.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2">
          <div className="bg-surface p-8">
            <h2 className="text-sm font-medium text-chalk">Office location</h2>
            <p className="mt-3 text-sm leading-relaxed text-stone">
              {FIRM_CONFIG.city}, {FIRM_CONFIG.state}
              <br />
              {FIRM_CONFIG.country}
              <br />
              Time zone: {FIRM_CONFIG.timezone} (IST)
            </p>
          </div>
          <div className="bg-surface p-8">
            <h2 className="text-sm font-medium text-chalk">Electronic correspondence</h2>
            <p className="mt-3 text-sm leading-relaxed text-stone">
              General intake: {FIRM_CONFIG.contactEmail}
              <br />
              Privacy / Grievance Officer: {FIRM_CONFIG.grievanceOfficerEmail}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/assessment"
            className="inline-flex items-center justify-center bg-cta px-6 py-3 text-sm font-medium text-ink"
          >
            Open Case Assessment Portal
          </Link>
          <Link
            href="/privacy"
            className="inline-flex items-center justify-center border border-hairline px-6 py-3 text-sm font-medium text-chalk hover:border-chalk"
          >
            Data rights and grievance form
          </Link>
        </div>
      </div>
    </section>
  );
}
