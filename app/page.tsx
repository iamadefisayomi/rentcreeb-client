import type { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import MobileAppLanding from "./mobile-app/MobileAppLanding";

// The site's front door is the app landing page (also served at /mobile-app). The previous homepage lives at /home.
export const metadata: Metadata = {
  title: "RentCreeb: real estate in your pocket",
  description:
    "Find verified homes, book inspections, pay rent, save with RentKeepa and get repairs done, all in the RentCreeb app. Built for tenants, landlords, agents, artisans and investors. Download on the App Store and Google Play.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "The RentCreeb app",
    description: "Real estate, simplified. Find, rent, save, manage and fix, all in one app.",
    images: [{ url: "/mobile-app/tenant-home.webp", width: 780, height: 1688 }],
  },
};

export default function Index() {
  return (
    <BaseLayout>
      <MobileAppLanding />
    </BaseLayout>
  );
}
