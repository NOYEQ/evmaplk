import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/layout/Footer";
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
    default: "PowerEVLK — Sri Lanka EV Charging Map & Live Status",
    template: "%s | PowerEVLK",
  },
  description:
    "Find CCS2, CHAdeMO, GB/T, Type 2, and wall-outlet EV charging stations across Sri Lanka with crowdsourced live status check-ins and offline PWA access.",
  alternates: {
    canonical: canonicalBase,
  },
  manifest: withBasePath("/manifest.json"),
  icons: {
    icon: [
      { url: withBasePath("/icons/favicon-32.png"), sizes: "32x32", type: "image/png" },
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/icons/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
  applicationName: "PowerEVLK",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PowerEVLK",
  },
  openGraph: {
    type: "website",
    url: canonicalBase,
    siteName: "PowerEVLK",
    title: "PowerEVLK — Sri Lanka EV Charging Map & Live Status",
    description:
      "Cross-network EV charging station directory and crowdsourced reliability platform for Sri Lanka.",
    images: [
      {
        url: `${canonicalBase}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "PowerEVLK — Sri Lanka EV Charging Map & Live Status",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PowerEVLK — Sri Lanka EV Charging Map & Live Status",
    description:
      "Find CCS2, CHAdeMO, GB/T, Type 2, and wall-outlet EV chargers across Sri Lanka with live crowdsourced check-ins.",
    images: [`${canonicalBase}/og-image.png`],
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
        <Footer />
      </body>
    </html>
  );
}
