import BaseLayout from "@/sections/layout";
import ExploreGallery from "@/sections/home/ExploreGallery";
import OurServices from "@/sections/ourServices";
import Testimonials from "@/sections/testimonials";
import HowWeWork from "@/sections/OurWork";
import JoinUsItem from "@/sections/JoinWaitList";

import FeaturedProperties, {
  FeaturedPropertiesSkeleton,
} from "@/sections/property/FeaturedSection";

import ExploreProperties, {
  ExplorePropertiesSkeleton,
} from "@/sections/property/ExploreProperties";

import { HomeSearchBox2 } from "@/sections/SearchForms/HomeSearchBox2";
import { getProperties } from "@/actions/properties";
import { getSpotlight } from "@/actions/promotions";
import { toWebProperty } from "@/lib/adapters";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from "@/components/ui/avatar";

import { Button } from "@/components/ui/button";
import { Noto_Serif } from "next/font/google";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ path: "/home", title: "One platform for every property need in Nigeria",
    description: "Rent, buy, short-let, co-tenancy, rent savings and trusted artisans: everything RentCreeb offers tenants, landlords, agents and investors in Nigeria." });
}
import Link from "next/link";
import Image from "next/image";
import { Suspense, cache } from "react";
import HeroTypewriter from "@/sections/home/HeroTypewriter";

const notoSerif = Noto_Serif({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const propUsers = [
  "https://images.unsplash.com/photo-1566165335512-bb5ba58365b4?q=80&w=710&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1585532487868-ae1ab18246d0?q=80&w=687&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1624605327959-6986705cb194?q=80&w=687&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1773592617583-6c56c05a9239?q=80&w=687&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1678737210578-eaf634c8d342?q=80&w=687&auto=format&fit=crop",
];

/**
 * One request for both listing sections: the newest 8 listings, first 4 "Featured", next 4 "Explore".
 * Each section awaits it inside its own <Suspense>, so the hero and the static sections render right away.
 */
const getHomeListings = cache(async () => {
  // Homepage Spotlight (migration 047): paid spotlight listings come first in Featured, labelled Sponsored.
  const [{ properties }, spot] = await Promise.all([getProperties({ limit: 8 }), getSpotlight()]);
  const spotlight = (spot.listings ?? []).map((p: any) => toWebProperty(p)).filter(Boolean) as any[];
  const ids = new Set(spotlight.map((p) => p._id));
  const rest = properties.filter((p: any) => !ids.has(p._id));
  const featured = [...spotlight, ...rest].slice(0, Math.max(4, Math.min(8, spotlight.length)));
  const shown = new Set(featured.map((p: any) => p._id));
  return { featured, explore: rest.filter((p: any) => !shown.has(p._id)).slice(0, 4) };
});

async function FeaturedSection() {
  return <FeaturedProperties properties={(await getHomeListings()).featured} />;
}

async function ExploreSection() {
  return <ExploreProperties properties={(await getHomeListings()).explore} />;
}

export default function Index() {
  return (
    <BaseLayout>
      {/* Hero Section */}
      <section className="relative py-20 min-h-[90vh] flex items-center justify-center">
        <Image
          src="/home-hero.webp"
          alt="RentCreeb property search"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* The darkening that used to be baked into the 3 MB SVG hero */}
        <div aria-hidden className="absolute inset-0 bg-black/50" />

        <div className="relative z-10 py-8 flex flex-col p-6 md:p-0 md:grid grid-cols-4 md:gap-4 gap-8 mx-auto w-full max-w-8xl">
          <div className="col-span-3 flex flex-col items-start justify-between md:gap-4 gap-10">
            {/* Rotating headline + sub text with typing effect (client component) */}
            <HeroTypewriter headlineClassName={notoSerif.className} />

            <div className="flex flex-col items-start gap-1">
              <p className="text-[10px] font-light text-white">
                Trusted by property teams
              </p>

              <div className="flex items-center gap-2">
                <AvatarGroup>
                  {propUsers.map((user, index) => (
                    <Avatar key={index}>
                      <AvatarImage
                        className="object-cover rounded-full"
                        src={user}
                        alt="Property professional"
                      />
                      <AvatarFallback>RC</AvatarFallback>
                    </Avatar>
                  ))}
                </AvatarGroup>

                <p className="text-[10.5px] text-white">
                  Used by 60+
                  <br />
                  developers and builders
                </p>
              </div>
            </div>
          </div>

          <div className="col-span-1">
            <HomeSearchBox2 />
          </div>
        </div>
      </section>

      {/* Explore Properties */}
      <Suspense fallback={<ExplorePropertiesSkeleton />}>
        <ExploreSection />
      </Suspense>

      {/* Join Waitlist */}
      <JoinUsItem />

      {/* Explore Gallery */}
      <Suspense fallback={<div className="min-h-[40vh]" />}>
        <ExploreGallery />
      </Suspense>

      {/* Our Services */}
      <OurServices />

      {/* Featured Properties */}
      <Suspense fallback={<FeaturedPropertiesSkeleton />}>
        <FeaturedSection />
      </Suspense>

      {/* How RentCreeb Works */}
      <HowWeWork />

      {/* Testimonials */}
      <Suspense fallback={<div className="w-full bg-slate-100 md:h-[80vh]" />}>
        <Testimonials />
      </Suspense>

      {/* Final Call to Action */}
      <section className="w-full bg-primary flex items-center justify-center p-6 py-16 md:p-20">
        <div className="group w-full relative md:max-w-[60%] flex items-center bg-slate-950 rounded-3xl min-h-[50vh] overflow-hidden p-8 md:p-16">
          <div className="relative z-10 flex flex-col items-start gap-3">
            <h2 className="text-white text-[28px] font-semibold">
              Ready to be part of
              <br />
              <span className="text-primary">RentCreeb 2.0?</span>
            </h2>

            <p className="text-muted font-light text-xs">
              Thousands of landlords, tenants, artisans
              <br />
              and developers are already preparing.
              <br />
              Don&apos;t miss your spot.
            </p>

            <Link href="/waitlist">
              <Button
                variant="secondary"
                size="lg"
                className="text-primary mt-2 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-primary/30"
              >
                Join The Waitlist
                <ArrowRight className="text-primary size-3 ml-2 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>

          <img
            src="/readySVG.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -bottom-10 w-[55%] opacity-80 transition-all duration-700 ease-out group-hover:scale-110 group-hover:-translate-x-3 group-hover:-translate-y-3 group-hover:opacity-100"
          />
        </div>
      </section>
    </BaseLayout>
  );
}

