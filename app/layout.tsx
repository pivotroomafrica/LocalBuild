import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Ethiopic } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import "./site.css";
import "./theme.css";
import { isProductionSite, siteUrl } from "@/lib/site";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { StyleGuard } from "@/components/pwa/StyleGuard";
import { ThemeScript } from "@/components/theme/ThemeScript";

/** Inter carries all UI text (weights 400/500/600); Satoshi Bold is the
 * display face for headings and the wordmark (website design). */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

/** Amharic text (the home page quote). Only loaded where it is used. */
const notoEthiopic = Noto_Sans_Ethiopic({
  variable: "--font-noto-ethiopic",
  subsets: ["ethiopic"],
  weight: ["500", "700"],
  preload: false,
});

/** Satoshi Bold: headings and the Pivotroom wordmark (BrandLogo). */
const satoshi = localFont({
  src: "./fonts/Satoshi-Bold.woff2",
  variable: "--font-satoshi",
  weight: "700",
  display: "swap",
});

/**
 * Material Symbols Outlined, weight 400 -- the one icon family the
 * guideline specifies (section 16). Self-hosted from the same guideline
 * bundle rather than a Google Fonts stylesheet dependency, so icons
 * render offline/in this sandbox identically to production.
 */
const materialSymbols = localFont({
  src: "./fonts/MaterialSymbolsOutlined.woff2",
  variable: "--font-material-symbols",
  weight: "400",
  display: "swap",
});

const appUrl = siteUrl();

export const metadata: Metadata = {
  ...(appUrl ? { metadataBase: new URL(appUrl) } : {}),
  // Staging and local copies stay out of search results.
  ...(isProductionSite() ? {} : { robots: { index: false, follow: false } }),
  title: "Pivotroom",
  description:
    "B2B platform for companies in Ethiopia and Africa: describe what your business needs and Pivotroom finds verified distributors, suppliers, buyers and partners, plus senior experts to book.",
  applicationName: "Pivotroom",
  openGraph: { siteName: "Pivotroom.Africa", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  // Search Console / Bing Webmaster ownership codes (public values, set in
  // the host's environment variables).
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  // iPhone/iPad "Add to Home Screen": opens full screen, named Pivotroom.
  appleWebApp: { capable: true, title: "Pivotroom", statusBarStyle: "default" },
};

/** Browser and installed-app chrome colour (brand ink). */
export const viewport: Viewport = {
  themeColor: "#0D0F12",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // ThemeScript sets data-theme before React loads.
      suppressHydrationWarning
      className={`${inter.variable} ${notoEthiopic.variable} ${satoshi.variable} ${materialSymbols.variable} h-full antialiased`}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <PwaRegister />
        <VisitTracker />
        <StyleGuard />
      </body>
    </html>
  );
}
