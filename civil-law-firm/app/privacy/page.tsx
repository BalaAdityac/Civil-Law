import type { Metadata } from "next";
import GrievanceForm from "@/components/compliance/GrievanceForm";
import { FIRM_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy and DPDP Notice",
  description: "Privacy notice, cookie notice, retention policy, and DPDP Act data rights.",
};

export default function PrivacyPage() {
  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-4xl space-y-10 px-6 lg:px-10">
        <div>
          <h1 className="font-serif text-4xl text-chalk sm:text-5xl">
            Privacy and DPDP Notice
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-stone">
            Notice version: <span className="font-mono text-chalk">{FIRM_CONFIG.noticeVersion}</span> (draft — NEEDS_COUNSEL_SIGN_OFF prior to launch). Prepared for alignment with India&apos;s Digital Personal Data Protection Act, 2023 and Rules (main obligations effective 13 May 2027).
          </p>
        </div>

        <div className="space-y-6 border border-hairline bg-surface p-8 text-sm leading-relaxed text-stone">
          <div>
            <h2 className="font-serif text-xl text-chalk">Itemised purposes</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Preliminary intake triage and reference generation.</li>
              <li>Conflict-of-interest screening across parties, aliases, directors, and related entities.</li>
              <li>Consultation slot reservation, rescheduling, and reminders.</li>
              <li>Optional private encrypted document storage with expiring signed links.</li>
            </ul>
          </div>

          <div>
            <h2 className="font-serif text-xl text-chalk">Retention and legal hold</h2>
            <p className="mt-2">
              Records are retained only for the period required for conflict checking, limitation compliance, professional record-keeping, or statutory legal holds. Active legal hold flags suspend erasure until lifted by authorised counsel.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-xl text-chalk">Cookie notice</h2>
            <p className="mt-2">
              Only strictly necessary session/security cookies (staff authentication) and local browser preferences (BCI disclaimer acknowledgement and optional local intake drafts) are used. No advertising or third-party tracking analytics are loaded.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-xl text-chalk">Data location and processors</h2>
            <p className="mt-2">
              Database and private file storage are designed for hosting in India (Supabase Mumbai region, <span className="font-mono text-chalk">ap-south-1</span>). Data processing agreements (DPAs) with hosting, database, email, and security vendors must be executed prior to processing real client data.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-xl text-chalk">Grievance Officer</h2>
            <p className="mt-2">
              Contact: <span className="text-chalk">{FIRM_CONFIG.grievanceOfficerEmail}</span>.
            </p>
          </div>
        </div>

        <GrievanceForm />
      </div>
    </section>
  );
}
