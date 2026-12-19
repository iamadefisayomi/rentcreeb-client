import type { Metadata } from "next";
import { buildMetadata, getSeoConfig } from "@/lib/seo";
import BaseLayout from "@/sections/layout";
import MobileAppLanding from "./mobile-app/MobileAppLanding";

// The site's front door is the app landing page (also served at /mobile-app). The previous homepage lives at /home.
export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSeoConfig();
  return buildMetadata({
    path: "/", absoluteTitle: true,
    title: settings.homeTitle ?? "RentCreeb: verified homes for rent in Nigeria, in one app",
    description: settings.homeDescription ?? "Find verified homes for rent in Lagos, Abuja and across Nigeria. Book inspections safely, pay rent, save with RentKeepa and hire trusted artisans.",
    image: "/og-image.jpg",
  });
}

export default function Index() {
  return (
    <BaseLayout>
      <MobileAppLanding />
    </BaseLayout>
  );
}
