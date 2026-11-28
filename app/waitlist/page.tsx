import Link from "next/link";
import { BadgeCheck, CalendarCheck, Clock, MessageSquareHeart, PiggyBank, Rocket, Star, Wrench, type LucideIcon } from "lucide-react";
import BaseLayout from "@/sections/layout";
import WaitListForm from "@/sections/contact-us/WaitListForm";
import { StoreButtons } from "@/components/AppDownload";
import Routes from "@/Routes";

const PERKS: [LucideIcon, string, string][] = [
  [Star, "First access", "Use RentCreeb before it opens to the public."],
  [Clock, "Priority onboarding", "Skip the queue and get set up first, with help from our team."],
  [MessageSquareHeart, "Shape the product", "Early members tell us what to build and improve."],
  [Rocket, "Launch benefits", "Early sign-ups are first in line for launch offers."],
];

const COMING: [LucideIcon, string][] = [
  [BadgeCheck, "Verified listings, agents and landlords"],
  [CalendarCheck, "Safe inspection booking and rent payments"],
  [PiggyBank, "RentKeepa rent savings"],
  [Wrench, "Repairs by vetted artisans"],
];

export default function WaitListPage() {
  return (
    <BaseLayout>
      <div className="w-full bg-slate-50">
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 pb-24 pt-14 md:pb-28 md:pt-16">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-start gap-4">
            <p className="text-xs font-medium uppercase text-primary">Early access</p>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">Join the RentCreeb waitlist</h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-400">
              Be first in line when onboarding opens: one place to find verified homes, pay rent safely, save towards your next rent with RentKeepa and get repairs done.
            </p>
            <ul className="flex flex-wrap gap-2 pt-1">
              {COMING.map(([Icon, t]) => (
                <li key={t} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300"><Icon className="size-3.5 text-primary" />{t}</li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mx-auto -mt-14 grid w-full max-w-8xl items-start gap-6 px-4 pb-16 lg:grid-cols-[minmax(0,1fr)_340px]">
          <WaitListForm />

          <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-b from-[#0b1f66] to-[#0E1028] p-6">
              <h2 className="text-sm font-semibold text-white">Why join early?</h2>
              <ul className="flex flex-col gap-4">
                {PERKS.map(([Icon, t, d]) => (
                  <li key={t} className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary"><Icon className="size-4 text-white" /></span>
                    <span><span className="block text-xs font-semibold text-white">{t}</span><span className="text-[11px] text-slate-400">{d}</span></span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border bg-white p-6">
              <h2 className="text-sm font-semibold text-slate-800">The RentCreeb app</h2>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Coming to iPhone and Android. Waitlist members hear first when it is ready to download.</p>
              <div className="rounded-xl bg-slate-950 p-3"><StoreButtons size="sm" /></div>
            </div>

            <p className="px-1 text-[11px] text-muted-foreground">
              Questions? <Link href={Routes.contact} className="font-medium text-primary hover:underline">Contact us</Link> or read about <Link href={Routes.services} className="font-medium text-primary hover:underline">our services</Link>.
            </p>
          </aside>
        </div>
      </div>
    </BaseLayout>
  );
}
