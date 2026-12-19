import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, FileText, HeartHandshake, Lightbulb, MessageSquare, ShieldCheck, Target, Wrench, type LucideIcon } from "lucide-react";
import BaseLayout from "@/sections/layout";
import OpenRoles from "@/sections/careers/OpenRoles";
import FindApplication from "@/sections/careers/FindApplication";
import MyApplications from "@/sections/careers/MyApplications";
import { getOpenRoles } from "@/lib/careers";
import Routes from "@/Routes";

export const metadata: Metadata = {
  alternates: { canonical: "/careers" },
  title: "Careers",
  description: "Join RentCreeb and help build a simpler, fairer way to rent in Nigeria. See our open roles and apply online in minutes.",
};
export const revalidate = 60;

const VALUES: [LucideIcon, string, string][] = [
  [ShieldCheck, "Trust first", "We handle people's homes and money. We earn trust by being honest, careful and clear."],
  [Target, "Solve real problems", "We build for how renting actually works in Nigeria and measure what changes for people."],
  [Lightbulb, "Keep it simple", "Renting is stressful enough. We make the product, and how we explain it, simple."],
  [HeartHandshake, "Own it together", "Small team, big ownership. We share context, help each other and follow through."],
];

const STEPS: [LucideIcon, string, string][] = [
  [FileText, "Apply online", "Sign in with Google, pick a role, upload your CV and tell us about yourself."],
  [MessageSquare, "Hear from us", "Follow your application and message our team from your account."],
  [Briefcase, "Interview", "Meet the team by video, phone or in person. You confirm the time online."],
  [HeartHandshake, "Offer & onboarding", "Review and accept your offer online, then we get you set up."],
];

export default async function CareersPage() {
  const roles = await getOpenRoles();
  const n = roles.length;
  return (
    <BaseLayout>
      <div className="w-full bg-white">
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 py-14 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-start gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-white">
              <span className={`size-1.5 rounded-full ${n ? "bg-emerald-400" : "bg-slate-400"}`} />
              {n ? `We're hiring · ${n} open role${n === 1 ? "" : "s"}` : "Careers at RentCreeb"}
            </span>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">Help build a better way to rent.</h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-400">
              RentCreeb brings property discovery, safe payments, rent savings, property management and reliable repairs together in one place. Join a small team with a big job: making renting simpler and fairer for millions of people.
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              <a href={n ? "#open-roles" : "/careers/apply"} className="inline-flex h-11 items-center gap-1.5 rounded-md bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">
                {n ? "See open roles" : "Send a general application"} <ArrowRight className="size-3.5" />
              </a>
              <a href="#find-application" className="inline-flex h-11 items-center rounded-md border border-white/15 px-5 text-xs font-medium text-white hover:bg-white/5">Track my application</a>
            </div>
          </div>
        </section>

        <section id="open-roles" className="w-full scroll-mt-20 px-4 py-12 md:py-16">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium uppercase text-primary">Join the team</p>
              <h2 className="text-2xl font-semibold text-slate-800">Open roles</h2>
            </div>
            {n ? <OpenRoles roles={roles} /> : (
              <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed bg-slate-50 p-6 md:p-8">
                <Briefcase className="size-7 text-primary" />
                <p className="text-sm font-semibold text-slate-800">No open roles right now</p>
                <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">We are growing. Send a general application and we will reach out when a role fits your skills. New roles are posted on this page.</p>
                <Link href="/careers/apply" className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">Send a general application</Link>
              </div>
            )}
            {n > 0 && (
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-slate-50 p-5 md:flex-row md:items-center">
                <div><p className="text-sm font-semibold text-slate-800">Don&apos;t see the right role?</p><p className="text-xs text-muted-foreground">Send a general application and we will keep you in mind for future roles.</p></div>
                <Link href="/careers/apply" className="inline-flex h-10 shrink-0 items-center rounded-lg border bg-white px-5 text-xs font-medium text-slate-700 hover:border-primary hover:text-primary">General application</Link>
              </div>
            )}
          </div>
        </section>

        <section className="w-full bg-slate-50 px-4 py-12 md:py-16">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-6">
            <div className="flex flex-col gap-2"><p className="text-xs font-medium uppercase text-primary">How hiring works</p><h2 className="text-2xl font-semibold text-slate-800">From application to your first day</h2></div>
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([Icon, t, b], i) => (
                <li key={t} className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
                  <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span><span className="text-[11px] font-semibold text-slate-400">Step {i + 1}</span></div>
                  <h3 className="text-sm font-semibold text-slate-800">{t}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{b}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="w-full px-4 py-12 md:py-16">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-6">
            <div className="flex flex-col gap-2"><p className="text-xs font-medium uppercase text-primary">How we work</p><h2 className="text-2xl font-semibold text-slate-800">What we value</h2></div>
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

        <section id="find-application" className="w-full scroll-mt-20 bg-slate-50 px-4 py-12 md:py-16">
          <div className="mx-auto grid w-full max-w-8xl items-start gap-4 md:grid-cols-3">
            <MyApplications className="md:col-span-3" />
            <FindApplication />
            <div className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Wrench className="size-4 text-primary" /> Are you an artisan?</h3>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Plumbers, electricians, painters, cleaners and other tradespeople don&apos;t need to apply here. Join RentCreeb as an artisan in the app to receive repair jobs and get paid securely.</p>
              <Link href={Routes.services + "#artisans"} className="text-[11px] font-medium text-primary hover:underline">How it works for artisans</Link>
            </div>
            <div className="flex flex-col gap-2 rounded-2xl border bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-800">Questions?</h3>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Email us about careers at RentCreeb and we will get back to you.</p>
              <a href="mailto:careers@rentcreeb.com" className="text-[11px] font-medium text-primary hover:underline">careers@rentcreeb.com</a>
            </div>
          </div>
        </section>
      </div>
    </BaseLayout>
  );
}
