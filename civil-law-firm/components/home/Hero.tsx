"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck } from "lucide-react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border-hairline bg-ink">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(#F5F5F7 1px, transparent 1px), linear-gradient(90deg, #F5F5F7 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-6 py-28 lg:px-10 lg:py-40">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone"
        >
          <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
          Civil Litigation &amp; Advisory
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.1 }}
          className="mt-8 max-w-4xl font-serif text-5xl leading-[1.05] text-chalk sm:text-6xl lg:text-7xl"
        >
          Precision counsel for{" "}
          <span className="italic text-stone">disputes</span> that demand
          authority.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.25 }}
          className="mt-8 max-w-xl text-base leading-relaxed text-stone sm:text-lg"
        >
          Vantage &amp; Cross represents individuals and enterprises across
          contractual breaches, property and land tenure matters, tort
          liability, and complex corporate litigation — with the rigor of a
          courtroom and the discretion of private counsel.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.4 }}
          className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center"
        >
          {/* Text color explicitly updated to text-ink to make text legible against white background */}
          <Link
            href="/assessment"
            className="group inline-flex items-center justify-center gap-2 rounded-sm bg-cta px-8 py-4 text-sm font-semibold text-ink transition-all duration-700 ease-out hover:bg-chalk"
          >
            Begin Case Assessment
            <ArrowRight className="h-4 w-4 transition-transform duration-700 ease-out group-hover:translate-x-1" />
          </Link>
          <Link
            href="/schedule"
            className="inline-flex items-center justify-center gap-2 rounded-sm border border-border-hairline px-8 py-4 text-sm font-semibold text-chalk transition-colors duration-700 ease-out hover:bg-surface hover:border-chalk"
          >
            Schedule Consultation
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, ease: "easeOut", delay: 0.6 }}
          className="mt-24 grid grid-cols-2 gap-8 border-t border-border-hairline pt-10 sm:grid-cols-4"
        >
          {[
            { value: "27+", label: "Years in Civil Practice" },
            { value: "1,400+", label: "Matters Resolved" },
            { value: "$180M+", label: "Damages Recovered" },
            { value: "94%", label: "Pre-Trial Resolution" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-serif text-3xl text-chalk">{stat.value}</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-stone">
                {stat.label}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}