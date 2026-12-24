import type { Metadata, Viewport } from "next";
import { Header } from "@/components/layout/Header";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { SwRegistrar } from "@/components/layout/SwRegistrar";
import { getCanonicalSiteUrl, withBasePath } from "@/lib/base-path";
import "./globals.css";

const canonicalBase = getCanonicalSiteUrl();
const originUrl = new URL(canonicalBase).origin;

export const metadata: Metadata = {
  metadataBase: new URL(originUrl),
  title: {
    default: "EVMapLK — Sri Lanka EV Charging Map & Live Status",
    template: "%s | EVMapLK",
  },
  description:
    "Find CCS2, CHAdeMO, GB/T, Type 2, and wall-outlet EV charging stations across Sri Lanka with crowdsourced live status check-ins and offline PWA access.",
  alternates: {
    canonical: canonicalBase,
  },
  manifest: withBasePath("/manifest.json"),
  icons: {
    icon: withBasePath("/icons/icon.svg"),
    apple: withBasePath("/icons/icon-192.png"),
  },
  applicationName: "EVMapLK",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "EVMapLK",
  },
  openGraph: {
    type: "website",
    url: canonicalBase,
    siteName: "EVMapLK",
    title: "EVMapLK — Sri Lanka EV Charging Map & Live Status",
    description:
      "Cross-network EV charging station directory and crowdsourced reliability platform for Sri Lanka.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg"
        >
          Skip to main content
        </a>
        <SwRegistrar />
        <Header />
        <OfflineBanner />
        <main id="main-content">{children}</main>
      </body>
    </html>
  );
}
