import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Compass, Hammer, PiggyBank, TrendingUp, Users } from "lucide-react";
import BaseLayout from "@/sections/layout";
import AppDownload from "@/components/AppDownload";
import { Button } from "@/components/ui/button";
import Routes from "@/Routes";
import DemoPlayer from "./DemoPlayer";

export const metadata: Metadata = {
  title: "App demo: see RentCreeb in action | RentCreeb",
  description:
    "Watch how RentCreeb connects tenants, landlords, property managers, agents, developers, artisans and investors: discover homes, book inspections, manage properties and plan ahead for rent with RentKeepa.",
  openGraph: {
    title: "RentCreeb app demo",
    description: "Real estate. Simplified. A 100-second tour of the RentCreeb app.",
    images: [{ url: "/videos/rentcreeb-app-demo-poster.jpg", width: 1920, height: 1080 }],
    videos: [{ url: "/videos/rentcreeb-app-demo.mp4", width: 1920, height: 1080, type: "video/mp4" }],
  },
};

const ROLES: [typeof Compass, string, string][] = [
  [Compass, "Tenants", "Verified listings, smart filters and inspections booked in a few taps."],
  [Building2, "Landlords & managers", "Portfolio, occupancy, tenants, rent records and maintenance in one place."],
  [Users, "Agents & developers", "Listings, leads, inspections, projects, inventory and buyer pipeline."],
  [Hammer, "Artisans", "Nearby jobs, quotes and payments held safely until the work is done."],
  [TrendingUp, "Investors", "Opportunities and portfolio tracking, with projections clearly marked."],
  [PiggyBank, "RentKeepa", "Set a rent goal, save on a plan and track how ready you are for rent day."],
];

export default function AppDemoPage() {
  return (
    <BaseLayout>
      <div className="w-full bg-white">
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 pb-14 pt-12 md:pb-20 md:pt-16">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
            <div className="flex flex-col items-start gap-4">
              <p className="text-xs font-medium uppercase text-primary">App demo</p>
              <h1 className="max-w-3xl text-3xl font-semibold leading-tight text-white md:text-4xl">Real estate. Simplified.</h1>
              <p className="max-w-2xl text-xs leading-relaxed text-slate-400">
                One platform for everyone in real estate. See how tenants discover and inspect homes, how landlords and property managers stay on top of their properties, how professionals run their business, and how RentKeepa helps tenants prepare for rent.
              </p>
            </div>
            <DemoPlayer />
            <p className="text-[11px] leading-relaxed text-slate-500">
              The video uses demo data. RentKeepa is a savings and planning tool: the investment returns screen is a concept preview of a feature planned with a licensed partner, is not available yet, and shows projections that are not guaranteed.
            </p>
          </div>
        </section>

        <section className="w-full px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
            <div className="flex max-w-2xl flex-col gap-2">
              <p className="text-xs font-medium uppercase text-primary">What you just saw</p>
              <h2 className="text-2xl font-semibold text-slate-900">Every part of real estate, connected</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ROLES.map(([Icon, title, body]) => (
                <div key={title} className="flex flex-col gap-2 rounded-2xl border p-5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span>
                  <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                  <p className="text-xs leading-relaxed text-slate-500">{body}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={Routes.rent}><Button className="h-11 text-xs">Browse homes <ArrowRight className="ml-1 size-3.5" /></Button></Link>
              <Link href={Routes.rentkeepa}><Button variant="outline" className="h-11 text-xs">About RentKeepa</Button></Link>
            </div>
          </div>
        </section>

        <AppDownload />
      </div>
    </BaseLayout>
  );
}
