import Link from "next/link";
import { Scale } from "lucide-react";

const FOOTER_LINKS = [
  {
    heading: "Practice",
    items: [
      { label: "Contractual Disputes", href: "/#practice-areas" },
      { label: "Property & Land Tenure", href: "/#practice-areas" },
      { label: "Torts & Liability", href: "/#practice-areas" },
      { label: "Corporate Litigation", href: "/#practice-areas" },
    ],
  },
  {
    heading: "Firm",
    items: [
      { label: "Case Assessment", href: "/assessment" },
      { label: "Schedule Consultation", href: "/schedule" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-hairline bg-ink">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <Scale className="h-6 w-6 text-chalk" strokeWidth={1.5} />
              <span className="font-serif text-lg text-chalk">
                Vantage &amp; Cross Civil Law
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone">
              Authoritative civil counsel across contractual, property, tort,
              and corporate litigation matters.
            </p>
          </div>

          {FOOTER_LINKS.map((col) => (
            <div key={col.heading}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-stone">
                {col.heading}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-sm text-stone transition-colors duration-700 ease-out hover:text-chalk"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-hairline pt-8 md:flex-row md:items-center">
          <p className="text-xs text-stone">
            © {new Date().getFullYear()} Vantage &amp; Cross Civil Law. All
            rights reserved.
          </p>
          <p className="text-xs text-stone">
            Attorney Advertising. Prior results do not guarantee a similar
            outcome.
          </p>
        </div>
      </div>
    </footer>
  );
}