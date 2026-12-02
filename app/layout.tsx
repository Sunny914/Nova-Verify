import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Header, Footer, StorageNotice } from "../components/shared";
import { VerificationProvider } from "../context/verification-context";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Nova Verify | Health insurance verification", template: "%s | Nova Verify" },
  description: "A minute today. One less worry tomorrow. Review your personal and family details before your health insurance renewal.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={GeistSans.variable}>
    <body>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <VerificationProvider>
        <Header />
        <StorageNotice />
        <main id="main-content">{children}</main>
        <Footer />
      </VerificationProvider>
    </body>
  </html>;
}
