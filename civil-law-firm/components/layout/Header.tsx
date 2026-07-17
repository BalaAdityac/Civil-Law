"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Scale } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Practice Areas", href: "/#practice-areas" },
  { label: "Case Assessment", href: "/assessment" },
  { label: "Schedule Consultation", href: "/schedule" },
];

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border-hairline bg-ink/90 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          <Scale className="h-6 w-6 text-chalk" strokeWidth={1.5} />
          <span className="font-serif text-lg tracking-tight text-chalk">
            Vantage <span className="text-stone">&amp;</span> Cross
          </span>
        </Link>

        <nav className="hidden items-center gap-10 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-stone transition-colors duration-700 ease-out hover:text-chalk"
            >
              {link.label}
            </Link>
          ))}
          {/* Text color changed to text-ink for high contrast against the solid cta fill */}
          <Link
            href="/schedule"
            className={cn(
              "rounded-sm bg-cta px-5 py-2.5 text-sm font-semibold text-ink",
              "transition-all duration-700 ease-out hover:bg-chalk"
            )}
          >
            Request Counsel
          </Link>
        </nav>

        <button
          onClick={() => setOpen((v) => !v)}
          className="text-chalk md:hidden"
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="overflow-hidden border-t border-border-hairline bg-surface md:hidden"
          >
            <div className="flex flex-col gap-1 px-6 py-6">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="py-3 text-sm font-medium text-stone transition-colors duration-700 ease-out hover:text-chalk"
                >
                  {link.label}
                </Link>
              ))}
              {/* Mobile button variant text color also shifted to text-ink */}
              <Link
                href="/schedule"
                onClick={() => setOpen(false)}
                className="mt-3 rounded-sm bg-cta px-5 py-3 text-center text-sm font-semibold text-ink transition-all duration-700 ease-out hover:bg-chalk"
              >
                Request Counsel
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}