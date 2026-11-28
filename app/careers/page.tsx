import type { Metadata } from "next";
import Link from "next/link";
import { Code2, Compass, Handshake, HeartHandshake, Lightbulb, Megaphone, Palette, Headphones, MapPinned, ShieldCheck, Target, Wrench, type LucideIcon } from "lucide-react";
import BaseLayout from "@/sections/layout";
import ApplicationForm from "@/sections/careers/ApplicationForm";
import Routes from "@/Routes";

export const metadata: Metadata = {
  title: "Careers | RentCreeb",
  description: "Help build a simpler, more transparent way to rent in Nigeria. Learn how we work and send RentCreeb a general application.",
};

const VALUES: [LucideIcon, string, string][] = [
  [ShieldCheck, "Trust first", "We handle people's homes and money. We earn trust by being honest, careful and clear, even when it is harder."],
  [Target, "Solve real problems", "We build for how renting actually works in Nigeria, and we measure success by what changes for renters, landlords and artisans."],
  [Lightbulb, "Keep it simple", "Renting is stressful enough. We work hard so the product, and the way we explain it, is simple."],
  [HeartHandshake, "Own it together", "Small team, big ownership. We share context, help each other and follow through."],
];

const TEAMS: [LucideIcon, string, string][] = [
  [Code2, "Engineering", "Mobile, web and backend: payments, search, messaging, security and the tools that run RentCreeb."],
  [Palette, "Product & design", "Understand our users deeply and design experiences that feel simple and trustworthy."],
  [Headphones, "Support & operations", "Help users every day, review listings and verifications, and keep the platform safe."],
  [Handshake, "Partnerships & sales", "Work with landlords, estate managers, agents, developers and financial partners."],
  [Megaphone, "Marketing & community", "Tell the RentCreeb story and grow communities of renters, landlords and artisans."],
  [MapPinned, "Field operations", "Verify properties and onboard artisans across our cities."],
];

export default function CareersPage() {
  return (
    <BaseLayout>
      <div className="w-full bg-white">
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-start gap-4">
            <p className="text-xs font-medium uppercase text-primary">Careers</p>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">Help build a better way to rent.</h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-400">
              RentCreeb brings property discovery, safe payments, rent savings, property management and reliable repairs together in one place. We are a small team with a big job: making renting simpler and fairer for millions of people.
            </p>
            <a href="#apply" className="mt-1 inline-flex h-11 items-center rounded-md bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">Send an application</a>
          </div>
        </section>

        <section className="w-full px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <div className="flex max-w-xl flex-col gap-2">
              <p className="text-xs font-medium uppercase text-primary">How we work</p>
              <h2 className="text-2xl font-semibold text-slate-800">What we value</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map(([Icon, t, b]) => (
                <div key={t} className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                  <h3 className="text-sm font-semibold text-slate-800">{t}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full bg-slate-50 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <div className="flex max-w-xl flex-col gap-2">
              <p className="text-xs font-medium uppercase text-primary">Where you could help</p>
              <h2 className="text-2xl font-semibold text-slate-800">Our teams</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEAMS.map(([Icon, t, b]) => (
                <div key={t} className="flex items-start gap-3 rounded-2xl border bg-white p-5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
                  <span><span className="block text-sm font-semibold text-slate-800">{t}</span><span className="text-xs leading-relaxed text-muted-foreground">{b}</span></span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="apply" className="w-full scroll-mt-20 px-4 py-14 md:py-20">
          <div className="mx-auto grid w-full max-w-8xl items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <ApplicationForm />
            <aside className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 rounded-2xl border bg-slate-50 p-5">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Compass className="size-4 text-primary" /> Open roles</h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  There are no open roles listed right now. We are growing, so send a general application and we will reach out when a role fits your skills. New roles will be posted on this page.
                </p>
              </div>
              <div className="flex flex-col gap-2 rounded-2xl border bg-slate-50 p-5">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Wrench className="size-4 text-primary" /> Are you an artisan?</h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Plumbers, electricians, painters, cleaners and other tradespeople don&apos;t need to apply here. Join RentCreeb as an artisan in the app to receive repair jobs and get paid securely.
                </p>
                <Link href={Routes.services + "#artisans"} className="text-[11px] font-medium text-primary hover:underline">How it works for artisans</Link>
              </div>
              <p className="px-1 text-[11px] text-muted-foreground">
                Questions? <a href="mailto:enquiry@rentcreeb.com" className="font-medium text-primary hover:underline">enquiry@rentcreeb.com</a>
              </p>
            </aside>
          </div>
        </section>
      </div>
    </BaseLayout>
  );
}
