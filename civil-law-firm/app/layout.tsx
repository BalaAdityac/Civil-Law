import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.your-firm-domain.com"),
  title: {
    default: "Vantage & Cross Civil Law — Contractual, Property & Litigation Counsel",
    template: "%s | Vantage & Cross Civil Law",
  },
  description:
    "Premier civil law counsel specializing in contractual disputes, real estate and land tenure law, tort and liability claims, and corporate commercial litigation.",
  keywords: [
    "civil law firm",
    "contractual disputes attorney",
    "real estate litigation",
    "tort liability claims",
    "corporate commercial litigation",
  ],
  openGraph: {
    title: "Vantage & Cross Civil Law",
    description:
      "Authority in contractual disputes, property law, torts, and corporate litigation.",
    type: "website",
    locale: "en_US",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="bg-ink text-chalk font-sans antialiased selection:bg-white selection:text-black">
        <div className="relative flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}