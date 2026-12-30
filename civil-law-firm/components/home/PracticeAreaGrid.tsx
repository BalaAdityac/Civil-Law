import Link from "next/link";
import { FileText, Home, Scale3d, Building2, ArrowUpRight } from "lucide-react";
import { PRACTICE_AREAS_META } from "@/lib/config";

const ICONS = {
  contractual: FileText,
  property: Home,
  tort: Scale3d,
  corporate: Building2,
} as const;

export default function PracticeAreaGrid() {
  return (
    <section id="practice-areas" className="bg-ink py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="border-b border-hairline pb-8">
          <h2 className="font-serif text-3xl text-chalk sm:text-4xl">Practice areas</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone">
            Select a practice area to review its factual scope and procedural overview.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-px border border-hairline bg-hairline md:grid-cols-2">
          {PRACTICE_AREAS_META.map((area) => {
            const Icon = ICONS[area.category];
            return (
              <Link
                key={area.slug}
                href={`/practice-areas/${area.slug}`}
                className="group flex flex-col justify-between bg-surface p-8 transition-colors hover:bg-surface-elevated"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Icon className="h-6 w-6 text-chalk" strokeWidth={1.5} />
                    <ArrowUpRight
                      className="h-4 w-4 text-stone transition-colors group-hover:text-chalk"
                      strokeWidth={1.5}
                    />
                  </div>
                  <h3 className="mt-6 font-serif text-2xl text-chalk">{area.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone">{area.summary}</p>
                </div>

                <ul className="mt-6 space-y-1.5 border-t border-hairline pt-4 text-xs text-stone">
                  {area.scope.slice(0, 3).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}