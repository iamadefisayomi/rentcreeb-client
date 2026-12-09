import type { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import MobileAppLanding from "./MobileAppLanding";

export const metadata: Metadata = {
  title: "The RentCreeb app: real estate in your pocket | RentCreeb",
  description:
    "Find verified homes, book inspections, pay rent, save with RentKeepa and get repairs done, all in the RentCreeb app. Built for tenants, landlords, agents, artisans and investors. Download on the App Store and Google Play.",
  alternates: { canonical: "/" }, // same page as the homepage
  openGraph: {
    title: "The RentCreeb app",
    description: "Real estate, simplified. Find, rent, save, manage and fix, all in one app.",
    images: [{ url: "/mobile-app/tenant-home.webp", width: 780, height: 1688 }],
  },
};

export default function MobileAppPage() {
  return (
    <BaseLayout>
      <MobileAppLanding />
    </BaseLayout>
  );
}
