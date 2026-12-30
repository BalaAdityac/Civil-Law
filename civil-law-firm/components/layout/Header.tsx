"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Scale } from "lucide-react";
import { FIRM_CONFIG } from "@/lib/config";

const NAV_LINKS = [
  { label: "Practice Areas", href: "/#practice-areas" },
  { label: "Advocates", href: "/advocates" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Case Assessment", href: "/assessment" },
];

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-ink/95 backdrop-blur-sm">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2.5 text-chalk">
          <Scale className="h-5 w-5 text-chalk" strokeWidth={1.5} />
          <span className="font-serif text-lg tracking-tight">{FIRM_CONFIG.shortName}</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-stone transition-colors hover:text-chalk"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/schedule"
            className="bg-cta px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-chalk/90"
          >
            Consultation Scheduler
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="p-2 text-chalk lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-hairline bg-surface lg:hidden"
        >
          <div className="flex flex-col px-6 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-hairline py-3 text-sm text-stone hover:text-chalk"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/schedule"
              onClick={() => setOpen(false)}
              className="mt-4 bg-cta px-4 py-2.5 text-center text-sm font-medium text-ink"
            >
              Consultation Scheduler
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}