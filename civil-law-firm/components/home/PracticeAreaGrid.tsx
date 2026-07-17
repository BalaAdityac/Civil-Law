"use client";

import { motion } from "framer-motion";
import { FileText, Home, Scale3d, Building2, ArrowUpRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface PracticeArea {
  icon: LucideIcon;
  title: string;
  description: string;
  points: string[];
}

const PRACTICE_AREAS: PracticeArea[] = [
  {
    icon: FileText,
    title: "Contractual Disputes & Breaches",
    description:
      "Enforcement, breach remediation, and negotiated resolution across commercial and private agreements.",
    points: ["Breach of Contract", "Specific Performance", "Contract Rescission"],
  },
  {
    icon: Home,
    title: "Property & Land Tenure",
    description:
      "Title disputes, boundary conflicts, and tenure matters spanning residential and commercial real estate.",
    points: ["Title Litigation", "Boundary Disputes", "Tenure & Easements"],
  },
  {
    icon: Scale3d,
    title: "Torts, Liability & Compensation",
    description:
      "Representation for negligence, liability exposure, and compensation claims requiring precise valuation.",
    points: ["Negligence Claims", "Liability Defense", "Damages Valuation"],
  },
  {
    icon: Building2,
    title: "Corporate & Commercial Litigation",
    description:
      "High-stakes commercial disputes, shareholder conflicts, and enterprise-level civil litigation strategy.",
    points: ["Shareholder Disputes", "Commercial Claims", "Regulatory Exposure"],
  },
];

export default function PracticeAreaGrid() {
  return (
    <section id="practice-areas" className="bg-ink py-28 lg:py-36">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-hairline pb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">
              Practice Modules
            </p>
            <h2 className="mt-3 max-w-2xl font-serif text-3xl text-chalk sm:text-4xl">
              Core authority in civil law infrastructure.
            </h2>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-px overflow-hidden border border-hairline bg-hairline sm:grid-cols-2">
          {PRACTICE_AREAS.map((area, i) => {
            const Icon = area.icon;
            return (
              <motion.div
                key={area.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.8, ease: "easeOut", delay: i * 0.08 }}
                className="group relative flex flex-col justify-between bg-surface p-10 transition-colors duration-700 ease-out hover:bg-[#161616]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Icon className="h-8 w-8 text-chalk" strokeWidth={1.25} />
                    <ArrowUpRight
                      className="h-5 w-5 text-stone opacity-0 transition-all duration-700 ease-out group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100"
                    />
                  </div>

                  <h3 className="mt-8 font-serif text-xl text-chalk">
                    {area.title}
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-stone">
                    {area.description}
                  </p>
                </div>

                <ul className="mt-8 flex flex-wrap gap-2">
                  {area.points.map((point) => (
                    <li
                      key={point}
                      className="rounded-sm border border-hairline px-3 py-1.5 text-xs text-stone"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}