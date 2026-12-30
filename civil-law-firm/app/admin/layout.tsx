import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Internal Administration",
    template: "%s | Internal Admin",
  },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[80vh] bg-ink text-chalk">{children}</div>;
}