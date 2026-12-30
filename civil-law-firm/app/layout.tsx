import type { Metadata } from "next";
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BciDisclaimerModal from "@/components/compliance/BciDisclaimerModal";
import { FIRM_CONFIG } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(FIRM_CONFIG.siteUrl),
  title: {
    default: `${FIRM_CONFIG.name} — Civil Litigation Information`,
    template: `%s | ${FIRM_CONFIG.shortName}`,
  },
  description:
    "Factual information about civil litigation practice areas including contractual disputes, property and land tenure, torts and compensation, and corporate litigation in India.",
  openGraph: {
    title: FIRM_CONFIG.name,
    description:
      "Factual information regarding civil litigation practice areas, intake procedure, and contact details.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body className="bg-ink font-sans text-chalk antialiased selection:bg-white selection:text-ink">
        <div className="relative flex min-h-screen flex-col">
          <Header />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <BciDisclaimerModal />
        </div>
      </body>
    </html>
  );
}