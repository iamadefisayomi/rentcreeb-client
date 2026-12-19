import SkipLink from "@/components/SkipLink";
import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import CustomToast from "@/components/CustomToast";
import LiveChat from "@/contexts/LiveChat";
import CookieBanner from "@/components/CookieBanner";
import { Suspense } from "react";
import SiteAnalytics from "@/components/SiteAnalytics";
import ReferralCapture from "@/components/ReferralCapture";
import WaitlistModal from "@/sections/contact-us/WaitListModal";
import { SiteAnnouncement, SiteConfigProvider } from "@/contexts/SiteConfig";
import { getSiteConfig } from "@/lib/siteConfig";
import { getSeoConfig, SITE } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import GoogleAnalytics from "@/components/GoogleAnalytics";


// Only the weights the site uses (light to extra-bold); each extra weight is another font file to download.
const poppins = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800"], display: "swap" });
 
// Zoom stays enabled: blocking pinch-zoom fails WCAG 1.4.4 (resize text) for people with low vision.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}
 
export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSeoConfig();
  return {
    metadataBase: new URL(SITE),
    title: { template: "%s | RentCreeb", default: "RentCreeb: verified homes for rent in Nigeria" },
    description: "Find verified houses and apartments for rent and sale in Nigeria, book inspections safely, pay rent and hire trusted artisans on RentCreeb.",
    applicationName: "RentCreeb",
    authors: [{ name: "RentCreeb", url: SITE }],
    openGraph: { siteName: "RentCreeb", locale: "en_NG", type: "website", images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "RentCreeb" }] },
    twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
    // Ownership tokens for Google Search Console and Bing Webmaster Tools, set in Admin → SEO (or the env fallbacks).
    verification: {
      google: settings.gscVerification ?? process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? undefined,
      other: (settings.bingVerification ?? process.env.NEXT_PUBLIC_BING_VERIFICATION) ? { "msvalidate.01": (settings.bingVerification ?? process.env.NEXT_PUBLIC_BING_VERIFICATION)! } : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [site, { settings }] = await Promise.all([getSiteConfig(), getSeoConfig()]);
  // Who RentCreeb is, from the official details in the admin Control centre only (nothing invented).
  const sameAs = [...Object.values(site.socials ?? {}), ...settings.organizationSameAs].filter((u): u is string => typeof u === "string" && u.startsWith("https://"));
  const org = {
    "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE}/#organization`, name: "RentCreeb", url: SITE, logo: `${SITE}/apple-touch-icon.png`,
    description: "Nigerian property platform for renting, buying, short stays, co-tenancy, rent savings and trusted home services.",
    areaServed: { "@type": "Country", name: "Nigeria" },
    ...(sameAs.length ? { sameAs: [...new Set(sameAs)] } : {}),
    ...(site.contact?.email || site.contact?.phone ? { contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", areaServed: "NG", availableLanguage: ["en"],
      ...(site.contact.email ? { email: site.contact.email } : {}), ...(site.contact.phone ? { telephone: site.contact.phone } : {}) }] } : {}),
  };
  const website = { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: "RentCreeb", inLanguage: "en-NG", publisher: { "@id": `${SITE}/#organization` } };
  
  return (
    <html lang="en">
      <head>
        {/* Listing photos come from these hosts: open the connection before the first photo is needed. */}
        <link rel="preconnect" href="https://rentcreeb.b-cdn.net" crossOrigin="" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <JsonLd data={[org, website]} />
      </head>
      <body
        className={cn(poppins.className, "antialiased bg-slate-50")}
      >
          {/* Settings from the admin Control centre: announcement bar, store links, contact details, hidden pages, waitlist popup */}
          <SkipLink />
          <SiteConfigProvider value={site}>
            <SiteAnnouncement />
            <CustomToast />
            <LiveChat />
            {/* Asks before any optional tracking; Vercel analytics and SiteAnalytics wait for a yes (lib/consent). */}
            <CookieBanner />
            <Suspense fallback={null}><SiteAnalytics /><ReferralCapture /></Suspense>
            <GoogleAnalytics id={settings.ga4Id ?? process.env.NEXT_PUBLIC_GA4_ID ?? null} />
            {site.waitlistPopup ? <WaitlistModal /> : null}
            {children}
          </SiteConfigProvider>
      </body>
    </html>
  );
}