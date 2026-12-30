import Link from "next/link";
import { Scale } from "lucide-react";
import { FIRM_CONFIG, PRACTICE_AREAS_META } from "@/lib/config";

export default function Footer() {
  return (
    <footer className="border-t border-hairline bg-ink">
      <div className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 text-chalk">
              <Scale className="h-5 w-5" strokeWidth={1.5} />
              <span className="font-serif text-base">{FIRM_CONFIG.shortName}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone">
              Factual information regarding civil litigation practice in {FIRM_CONFIG.city}, {FIRM_CONFIG.country}.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-medium text-chalk">Practice areas</h2>
            <ul className="mt-3 space-y-2 text-sm text-stone">
              {PRACTICE_AREAS_META.map((area) => (
                <li key={area.slug}>
                  <Link href={`/practice-areas/${area.slug}`} className="hover:text-chalk">
                    {area.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-medium text-chalk">Office</h2>
            <ul className="mt-3 space-y-2 text-sm text-stone">
              <li><Link href="/about" className="hover:text-chalk">About</Link></li>
              <li><Link href="/advocates" className="hover:text-chalk">Advocates</Link></li>
              <li><Link href="/contact" className="hover:text-chalk">Contact</Link></li>
              <li><Link href="/assessment" className="hover:text-chalk">Case Assessment</Link></li>
              <li><Link href="/schedule" className="hover:text-chalk">Consultation Scheduler</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-medium text-chalk">Notices</h2>
            <ul className="mt-3 space-y-2 text-sm text-stone">
              <li><Link href="/privacy" className="hover:text-chalk">Privacy &amp; DPDP Notice</Link></li>
              <li><Link href="/terms" className="hover:text-chalk">Terms &amp; Legal Disclaimer</Link></li>
              <li><Link href="/admin/login" className="hover:text-chalk">Staff sign in</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-hairline pt-6 text-xs text-stone md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} {FIRM_CONFIG.name}.</p>
          <p>
            Informational website only (Bar Council of India Rule 36). Submitting a form creates no advocate-client relationship.
          </p>
        </div>
      </div>
    </footer>
  );
}