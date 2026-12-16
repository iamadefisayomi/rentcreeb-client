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


// Only the weights the site uses (light to extra-bold); each extra weight is another font file to download.
const poppins = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800"], display: "swap" });
 
// Zoom stays enabled: blocking pinch-zoom fails WCAG 1.4.4 (resize text) for people with low vision.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}
 
export const metadata: Metadata = {
  title: {
    template: '%s | RentCreeb® - Your Trusted Home Rental Partner',
    default: 'RentCreeb® - Find Your Perfect Home',
  },
  metadataBase: new URL("https://www.rentcreeb.com"),
  description: 'RentCreeb® is your trusted platform for finding and renting homes. Explore a wide range of properties tailored to your needs. Secure, easy, and fast house renting.',
  keywords: 'house renting, home rental, RentCreeb, property rental, apartment renting, find homes, secure renting, trusted rental service',
  authors: [{ name: 'RentCreeb® Team', url: 'https://www.rentcreeb.com' }],
  openGraph: {
    title: 'RentCreeb® - Find Your Perfect Home',
    description: 'Explore a wide range of properties with RentCreeb®. Your trusted platform for secure and easy house renting.',
    url: 'https://www.rentcreeb.com',
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'RentCreeb® - Find Your Perfect Home',
      },
    ],
    siteName: 'RentCreeb',
    locale: 'en_NG',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RentCreeb® - Find Your Perfect Home',
    description: 'Verified homes, secure payments and tools for renting in Nigeria.',
    images: ['/og-image.jpg'],
  },
};


export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const site = await getSiteConfig();
  
  return (
    <html lang="en">
      <head>
        {/* Listing photos come from these hosts: open the connection before the first photo is needed. */}
        <link rel="preconnect" href="https://rentcreeb.b-cdn.net" crossOrigin="" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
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
            {site.waitlistPopup ? <WaitlistModal /> : null}
            {children}
          </SiteConfigProvider>
      </body>
    </html>
  );
}