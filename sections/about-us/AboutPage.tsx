"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BadgeCheck, BedDouble, Briefcase, Building2, Calculator, CalendarCheck, ClipboardCheck, Compass, FileText,
  Gavel, GitCompare, HandCoins, Handshake, HardHat, Heart, Home, KeyRound, Linkedin, Lock, Mail, MapPin, MapPinned,
  MessagesSquare, Phone as PhoneIcon, PiggyBank, Receipt, Scale, ShieldCheck, Sparkles, Star, Target, TrendingUp, UserCheck, Users,
  Wrench, type LucideIcon,
} from "lucide-react";
import Reveal from "@/components/Reveal";
import AppDownload from "@/components/AppDownload";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isHiddenHref, useSiteConfig } from "@/contexts/SiteConfig";
import { _teams } from "./_teams";

/* ------------------------------------------------------------------ */
/* Content: keep in line with what the app and website actually offer  */
/* ------------------------------------------------------------------ */

const PAINS: { pain: string; fix: string; icon: LucideIcon }[] = [
  { pain: "Fake listings and agents who disappear", fix: "Agents, landlords and artisans verify their identity (NIN) and listings are reviewed before they go live.", icon: BadgeCheck },
  { pain: "Paying to view a house that isn't there", fix: "Your inspection fee is held by RentCreeb and only released once the visit is confirmed with your one-time code.", icon: CalendarCheck },
  { pain: "A full year's rent due all at once", fix: "RentKeepa turns yearly rent into a savings plan, so you see how ready you are long before the due date.", icon: PiggyBank },
  { pain: "Repairs that drag on for weeks", fix: "Report a problem with photos, track it to completion, and have it fixed by vetted artisans who are paid when the job is approved.", icon: Wrench },
  { pain: "Receipts, leases and reminders on paper", fix: "Digital tenancies, lease agreements, receipts, reminders and reports, kept in one place for everyone involved.", icon: FileText },
];

type Audience = { id: string; label: string; icon: LucideIcon; title: string; intro: string; points: string[]; cta: { label: string; href: string } };

const AUDIENCES: Audience[] = [
  {
    id: "tenants", label: "Tenants", icon: Home, title: "Find, secure and live in your next home",
    intro: "From the first search to moving in and beyond, every step of renting in one place.",
    points: ["Verified listings for rent, sale and short let, on a list or a map", "Safe inspections with your fee held until the visit is confirmed", "Pay rent by card or transfer, in instalments where allowed", "Save towards rent with RentKeepa", "Report repairs and track them to completion", "Find verified people to share a home with"],
    cta: { label: "Browse homes for rent", href: "/for-rent" },
  },
  {
    id: "landlords", label: "Landlords & managers", icon: Building2, title: "Run properties without the paperwork",
    intro: "List, let and manage properties, tenants and repairs from one dashboard.",
    points: ["List properties with photos and video tours", "Screen applicants with verified identities", "Tenancies, lease agreements, renewals and automatic reminders", "Collect rent online and record offline payments", "Move-in and move-out condition reports", "Approve repair quotes and pay only when the work is done"],
    cta: { label: "See landlord services", href: "/services#landlords" },
  },
  {
    id: "agents", label: "Agents", icon: KeyRound, title: "Grow a trusted agency business",
    intro: "A verified profile, serious enquiries and inspections that run themselves.",
    points: ["A public, rated agent profile", "Enquiries and inspection bookings in one inbox", "Inspection fees paid out once the visit is confirmed with the tenant's code", "Reviews only from people who actually inspected"],
    cta: { label: "Find an agent", href: "/agents" },
  },
  {
    id: "artisans", label: "Artisans", icon: HardHat, title: "Steady jobs, paid on time",
    intro: "Plumbers, electricians, painters, cleaners and more, in a network of vetted professionals.",
    points: ["Job alerts in your service areas", "Inspect, quote and agree the schedule in the app", "Payments held safely and released when the customer approves", "Every completed job builds your reviews"],
    cta: { label: "Hire an artisan", href: "/artisans" },
  },
  {
    id: "developers", label: "Developers & investors", icon: TrendingUp, title: "Bring projects to the right people",
    intro: "Showcase developments to buyers and investors, or discover projects worth backing.",
    points: ["Present projects with plans, progress and pricing", "Receive leads directly", "Follow projects and keep a portfolio in one view", "Work out rental yield before you buy"],
    cta: { label: "Try the yield calculator", href: "/tools/yield-calculator" },
  },
];

const PRODUCTS: { icon: LucideIcon; title: string; body: string; href: string }[] = [
  { icon: Home, title: "Homes for rent", body: "Verified rentals across Nigeria, with the full cost to move in.", href: "/for-rent" },
  { icon: KeyRound, title: "Homes for sale", body: "Properties for sale from verified agents and owners.", href: "/for-sale" },
  { icon: BedDouble, title: "Stays", body: "Furnished short lets for nightly, weekly and monthly stays.", href: "/stays" },
  { icon: Users, title: "Co-Tenancy", body: "Share a home and split the rent with identity-verified co-tenants.", href: "/co-tenancy" },
  { icon: PiggyBank, title: "RentKeepa", body: "Plan ahead and save consistently towards your next rent.", href: "/rentkeepa" },
  { icon: Wrench, title: "Artisans", body: "Vetted plumbers, electricians, cleaners and more, with protected payments.", href: "/artisans" },
  { icon: UserCheck, title: "Agents", body: "Verified agents and estate managers, rated by real inspections.", href: "/agents" },
  { icon: Gavel, title: "Legal services", body: "Help with tenancy agreements, disputes, notices and title checks.", href: "/legal" },
  { icon: Handshake, title: "Partner services", body: "Vetted moving, cleaning, internet, insurance and valuation partners.", href: "/partners" },
  { icon: MapPinned, title: "Map search", body: "Explore homes by neighbourhood on a live map.", href: "/map" },
  { icon: GitCompare, title: "Compare homes", body: "Put up to four rentals side by side, costs included.", href: "/compare" },
  { icon: Calculator, title: "Yield calculator", body: "Estimate rental income and returns on a property.", href: "/tools/yield-calculator" },
];

const TRUST: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: BadgeCheck, title: "Verified people", body: "Agents, landlords, artisans and co-tenants verify their identity (NIN) before they can list, take jobs or join a home." },
  { icon: ShieldCheck, title: "Protected payments", body: "Payments are processed by Paystack and held by RentCreeb until the agreed condition is met." },
  { icon: Star, title: "Genuine reviews", body: "Only people who inspected a property or hired an artisan through RentCreeb can review them." },
  { icon: Lock, title: "Your data, protected", body: "We handle personal data under the Nigeria Data Protection Act 2023 and never sell it." },
];

const STEPS = [
  { icon: Compass, title: "Search", body: "Find a home that fits your budget and area from verified listings." },
  { icon: CalendarCheck, title: "Inspect", body: "Book a viewing. Your fee is held safely until the inspection is confirmed with your code." },
  { icon: ClipboardCheck, title: "Move in", body: "Agree terms, pay securely and keep your lease and receipts in the app." },
  { icon: Sparkles, title: "Live easy", body: "Save towards next year's rent, pay bills and get repairs done, all in one place." },
];

const VALUES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: ShieldCheck, title: "Trust first", body: "Every feature starts with one question: can people rely on this? Verification, held payments and honest reviews come before growth." },
  { icon: Scale, title: "Fair to every side", body: "Tenants, landlords, agents and artisans all need to win for renting to work. We build for the whole relationship." },
  { icon: MapPin, title: "Built for here", body: "Yearly rent, inspection fees, NIN, bank transfers: we design for how renting actually works in Nigeria and across Africa." },
  { icon: Heart, title: "Simple by default", body: "Renting is stressful enough. If something needs a manual, we haven't finished designing it." },
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AboutPage({ testimonials }: { testimonials?: ReactNode }) {
  const site = useSiteConfig();
  const visible = (href?: string) => !href || !isHiddenHref(href, site.hiddenPages);
  const audiences = AUDIENCES.filter((a) => visible(a.cta.href.split("#")[0]));
  const [tab, setTab] = useState(audiences[0]?.id ?? "tenants");
  const active = audiences.find((a) => a.id === tab) ?? audiences[0];
  const email = site.contact.email || "enquiry@rentcreeb.com";

  return (
    <div className="w-full bg-white">
      <style>{PAGE_CSS}</style>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 px-4 pb-16 pt-14 md:pb-24 md:pt-20">
        <div aria-hidden className="rc-float pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary/25 blur-3xl" />
        <div aria-hidden className="rc-float pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-blue-500/10 blur-3xl [animation-delay:-4s]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />

        <div className="relative mx-auto grid w-full max-w-8xl items-center gap-12 md:grid-cols-2">
          <div className="flex flex-col items-start gap-5">
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-blue-300">
                <span className="size-1.5 rounded-full bg-blue-400" /> About RentCreeb
              </p>
            </Reveal>
            <Reveal delay={100}>
              <h1 className="max-w-xl text-3xl font-semibold leading-tight text-white md:text-4xl">
                Renting in Nigeria, made <span className="bg-gradient-to-r from-blue-400 to-sky-300 bg-clip-text text-transparent">simple, safe and fair.</span>
              </h1>
            </Reveal>
            <Reveal delay={200}>
              <p className="max-w-lg text-xs leading-relaxed text-slate-300">
                RentCreeb is one connected platform where tenants, landlords, agents, property managers, artisans and developers
                find, rent, manage, maintain and save for homes, on the web and in the RentCreeb app.
              </p>
            </Reveal>
            <Reveal delay={300} className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/services"><Button className="h-11 px-5 text-xs">Explore our services <ArrowRight aria-hidden className="ml-1 size-4" /></Button></Link>
              <Link href="/app-demo"><Button variant="outline" className="h-11 border-white/20 bg-transparent px-5 text-xs text-white hover:bg-white/10 hover:text-white">Watch the app demo</Button></Link>
            </Reveal>
            <Reveal delay={400}>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-3 text-[11px] text-slate-400">
                {["Identity-verified users", "Payments by Paystack", "Data handled under the NDPA 2023"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5"><BadgeCheck aria-hidden className="size-3.5 text-blue-400" />{t}</li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Phones */}
          <Reveal direction="scale" delay={200} className="relative mx-auto h-[420px] w-full max-w-md md:h-[520px]">
            <Phone src="/mobile-app/landlord.webp" alt="RentCreeb landlord dashboard" className="left-0 top-10 w-[38%] -rotate-6 opacity-90" />
            <Phone src="/mobile-app/rentsave.webp" alt="RentKeepa savings plan in the RentCreeb app" className="right-0 top-10 w-[38%] rotate-6 opacity-90" />
            <Phone src="/mobile-app/tenant-home.webp" alt="RentCreeb tenant home screen" className="left-1/2 top-0 z-10 w-[44%] -translate-x-1/2 shadow-blue-500/30" priority />
          </Reveal>
        </div>
      </section>

      {/* ── Mission & vision ─────────────────────────────────── */}
      <section className="relative z-10 -mt-8 w-full px-4">
        <div className="mx-auto grid w-full max-w-8xl gap-4 md:grid-cols-2">
          {[
            { icon: Target, kicker: "Our mission", body: "To make renting simpler, safer and fairer for everyone involved, with technology built for how renting works in Africa." },
            { icon: Compass, kicker: "Our vision", body: "A future where finding, paying for and living in a home is as easy and trustworthy as any modern service people use every day." },
          ].map(({ icon: Icon, kicker, body }, i) => (
            <Reveal key={kicker} delay={i * 120} className="flex gap-4 rounded-2xl border bg-white p-6 shadow-xl shadow-slate-900/5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon aria-hidden className="size-5" /></span>
              <div className="flex flex-col gap-1">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-primary">{kicker}</h2>
                <p className="text-sm leading-relaxed text-slate-700">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Why we exist ─────────────────────────────────────── */}
      <section className="w-full px-4 py-16 md:py-24">
        <div className="mx-auto grid w-full max-w-8xl gap-10 md:grid-cols-[1fr_1.4fr]">
          <Reveal direction="left" className="flex flex-col gap-3 md:sticky md:top-24 md:self-start">
            <Kicker>Why we exist</Kicker>
            <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Renting shouldn&apos;t feel like a gamble.</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              For too many people, finding a home means fake listings, paying to view houses that don&apos;t exist and a full year&apos;s
              rent due at once. Landlords and agents juggle paper receipts, chat threads and missed payments. Artisans wait to get paid.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              RentCreeb exists to fix that, by putting every step of renting on one platform people can trust.
            </p>
          </Reveal>
          <ol className="flex flex-col gap-3">
            {PAINS.map(({ pain, fix, icon: Icon }, i) => (
              <Reveal as="li" key={pain} delay={i * 80} className="group grid grid-cols-[auto_1fr] gap-4 rounded-2xl border bg-slate-50/60 p-5 transition-colors hover:border-primary/30 hover:bg-white">
                <span className="flex size-10 items-center justify-center rounded-xl bg-white text-primary shadow-sm ring-1 ring-slate-200 transition-colors group-hover:bg-primary group-hover:text-white group-hover:ring-primary">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="text-[11px] font-medium text-slate-500 line-through decoration-rose-400/70">{pain}</p>
                  <p className="text-xs leading-relaxed text-slate-800">{fix}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Who it's for (tabs) ──────────────────────────────── */}
      {active && (
        <section className="w-full bg-slate-50 px-4 py-16 md:py-24">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
            <Reveal className="flex max-w-2xl flex-col gap-2">
              <Kicker>One platform, every side of renting</Kicker>
              <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Built for everyone a home brings together.</h2>
            </Reveal>

            <div role="tablist" aria-label="Who RentCreeb is for" className="flex gap-2 overflow-x-auto pb-1">
              {audiences.map((a) => (
                <button key={a.id} type="button" role="tab" id={`tab-${a.id}`} aria-selected={a.id === active.id} aria-controls={`panel-${a.id}`}
                  onClick={() => setTab(a.id)}
                  className={cn("flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors",
                    a.id === active.id ? "border-primary bg-primary text-white shadow-md shadow-primary/20" : "bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900")}>
                  <a.icon aria-hidden className="size-4" /> {a.label}
                </button>
              ))}
            </div>

            <div key={active.id} role="tabpanel" id={`panel-${active.id}`} aria-labelledby={`tab-${active.id}`}
              className="rc-in grid gap-6 rounded-3xl border bg-white p-6 md:grid-cols-[1fr_1.3fr] md:p-10">
              <div className="flex flex-col items-start gap-3">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><active.icon aria-hidden className="size-6" /></span>
                <h3 className="text-xl font-semibold text-slate-900">{active.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{active.intro}</p>
                <Link href={active.cta.href} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline">
                  {active.cta.label} <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {active.points.map((p) => (
                  <li key={p} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <BadgeCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" /> {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ── Everything RentCreeb does ────────────────────────── */}
      <section className="w-full px-4 py-16 md:py-24">
        <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
          <Reveal className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div className="flex max-w-2xl flex-col gap-2">
              <Kicker>What we offer</Kicker>
              <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Everything RentCreeb does, in one place.</h2>
            </div>
            {visible("/services") && (
              <Link href="/services" className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline">
                All services in detail <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            )}
          </Reveal>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {PRODUCTS.filter((p) => visible(p.href)).map(({ icon: Icon, title, body, href }, i) => (
              <Reveal as="li" key={title} delay={(i % 4) * 70} className="group h-full">
                <Link href={href} className="block h-full rounded-2xl">
                <div className="flex h-full flex-col gap-2 rounded-2xl border bg-white p-4 transition-all md:gap-3 md:p-5 duration-300 group-hover:-translate-y-1 group-hover:border-primary/30 group-hover:shadow-lg group-hover:shadow-primary/5">
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icon aria-hidden className="size-5" /></span>
                    <ArrowRight aria-hidden className="hidden size-4 -translate-x-1 text-slate-300 sm:block transition-all group-hover:translate-x-0 group-hover:text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">{body}</p>
                </div>
                </Link>
              </Reveal>
            ))}
          </ul>
          <Reveal className="flex items-center gap-3 rounded-2xl border border-dashed border-amber-200 bg-amber-50/60 px-5 py-4 text-xs text-slate-700">
            <Receipt aria-hidden className="size-5 shrink-0 text-amber-600" />
            <span><span className="font-semibold">Coming soon:</span> bills and utilities (airtime, data, electricity and TV) paid inside the RentCreeb app.</span>
          </Reveal>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section className="w-full bg-slate-950 px-4 py-16 md:py-24">
        <div className="mx-auto flex w-full max-w-8xl flex-col gap-10">
          <Reveal className="flex max-w-2xl flex-col gap-2">
            <p className="text-xs font-medium uppercase text-blue-400">How renting works on RentCreeb</p>
            <h2 className="text-2xl font-semibold text-white md:text-3xl">From search to settled in, safely.</h2>
          </Reveal>
          <ol className="relative grid gap-4 md:grid-cols-4">
            <div aria-hidden className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent md:block" />
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <Reveal as="li" key={title} delay={i * 120} className="relative flex flex-col gap-3">
                <span className="relative flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-slate-900 text-blue-400 shadow-lg shadow-blue-950">
                  <Icon aria-hidden className="size-5" />
                  <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-white">{i + 1}</span>
                </span>
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="text-[11px] leading-relaxed text-slate-400">{body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Trust ────────────────────────────────────────────── */}
      <section className="w-full px-4 py-16 md:py-24">
        <div className="mx-auto grid w-full max-w-8xl gap-10 md:grid-cols-[1fr_1.6fr] md:items-center">
          <Reveal direction="left" className="flex flex-col gap-3">
            <Kicker>Trust and safety</Kicker>
            <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Safety isn&apos;t a feature. It&apos;s the foundation.</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Every money movement and every new person on RentCreeb passes through checks designed to protect the other side of the deal.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs">
              {visible("/privacy") && <Link href="/privacy" className="text-primary underline underline-offset-2">Privacy policy</Link>}
              {visible("/terms") && <Link href="/terms" className="text-primary underline underline-offset-2">Terms of service</Link>}
            </div>
          </Reveal>
          <ul className="grid gap-3 sm:grid-cols-2">
            {TRUST.map(({ icon: Icon, title, body }, i) => (
              <Reveal as="li" key={title} delay={i * 90} className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-blue-50 to-white p-5 ring-1 ring-blue-100">
                <Icon aria-hidden className="size-6 text-primary" />
                <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                <p className="text-[11px] leading-relaxed text-slate-600">{body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Values ───────────────────────────────────────────── */}
      <section className="w-full bg-slate-50 px-4 py-16 md:py-24">
        <div className="mx-auto flex w-full max-w-8xl flex-col gap-8">
          <Reveal className="flex max-w-2xl flex-col gap-2">
            <Kicker>What we believe</Kicker>
            <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">The values behind every decision.</h2>
          </Reveal>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, body }, i) => (
              <Reveal as="li" key={title} delay={i * 90} className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
                <span className="text-[11px] font-semibold text-slate-500">0{i + 1}</span>
                <Icon aria-hidden className="size-6 text-primary" />
                <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Team ─────────────────────────────────────────────── */}
      <section id="our-team" className="w-full scroll-mt-20 px-4 py-16 md:py-24">
        <div className="mx-auto flex w-full max-w-8xl flex-col gap-10">
          <Reveal className="flex max-w-2xl flex-col gap-2">
            <Kicker>The people behind RentCreeb</Kicker>
            <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Meet the team.</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">Product, technology, operations, communications and legal, working on one goal: renting that works.</p>
          </Reveal>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {_teams.map((m, i) => (
              <Reveal as="li" key={m.id} delay={(i % 4) * 80} className="group">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-blue-100 to-blue-50">
                  <Image src={m.image} alt={`Portrait of ${m.name}`} width={400} height={480}
                    className="aspect-[5/6] w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                  <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/40 to-transparent" />
                  <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn (opens in a new tab)`}
                    className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-white text-primary shadow-md transition-transform hover:scale-110">
                    <Linkedin aria-hidden className="size-4" />
                  </a>
                </div>
                <div className="flex flex-col gap-0.5 px-1 pt-3">
                  <h3 className="text-sm font-semibold capitalize text-slate-900">{m.name}</h3>
                  <p className="text-[11px] capitalize text-muted-foreground">{m.role}</p>
                </div>
              </Reveal>
            ))}
            {visible("/careers") && (
              <Reveal as="li" delay={(_teams.length % 4) * 80}>
                <Link href="/careers" className="flex aspect-[5/6] w-full flex-col items-start justify-end gap-2 rounded-3xl border-2 border-dashed border-slate-200 p-5 transition-colors hover:border-primary hover:bg-primary/5">
                  <Briefcase aria-hidden className="size-6 text-primary" />
                  <span className="text-sm font-semibold text-slate-900">This could be you</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-primary">See careers <ArrowRight aria-hidden className="size-3" /></span>
                </Link>
              </Reveal>
            )}
          </ul>
        </div>
      </section>

      {testimonials}

      {/* ── Get in touch ─────────────────────────────────────── */}
      <section className="w-full px-4 py-16 md:py-24">
        <div className="mx-auto grid w-full max-w-8xl gap-4 md:grid-cols-3">
          <Reveal className="relative flex flex-col gap-3 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-blue-700 p-6 text-white md:row-span-2 md:p-8">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-white/10 blur-2xl" />
            <MessagesSquare aria-hidden className="size-7" />
            <h2 className="text-2xl font-semibold">Talk to us</h2>
            <p className="text-xs leading-relaxed text-blue-100">Questions, partnerships or press: we&apos;d love to hear from you.</p>
            <ul className="mt-auto flex flex-col gap-2 pt-3 text-xs">
              <li><a href={`mailto:${email}`} className="flex items-center gap-2 underline-offset-4 hover:underline"><Mail aria-hidden className="size-4" /> {email}</a></li>
              {site.contact.phone && <li><a href={`tel:${site.contact.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 underline-offset-4 hover:underline"><PhoneIcon aria-hidden className="size-4" /> {site.contact.phone}</a></li>}
              {site.contact.address && <li className="flex items-start gap-2"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0" /> {site.contact.address}</li>}
            </ul>
          </Reveal>
          {[
            { href: "/contact", icon: Mail, title: "Send a message", body: "Use our contact form and the team will get back to you." },
            { href: "/faq", icon: HandCoins, title: "Read the FAQ", body: "Answers about payments, inspections, RentKeepa and more." },
            { href: "/partners", icon: Handshake, title: "Partner with us", body: "Offer moving, cleaning, insurance or other services to RentCreeb users." },
            { href: "/careers", icon: Briefcase, title: "Join the team", body: "Help build a simpler, more transparent way to rent." },
          ].filter((c) => visible(c.href)).slice(0, 4).map(({ href, icon: Icon, title, body }, i) => (
            <Reveal key={href} delay={(i + 1) * 80}>
              <Link href={href} className="group flex h-full items-start gap-4 rounded-3xl border p-6 transition-colors hover:border-primary/30 hover:bg-slate-50">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon aria-hidden className="size-5" /></span>
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-1 text-sm font-semibold text-slate-900">{title} <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-1" /></span>
                  <span className="text-[11px] leading-relaxed text-muted-foreground">{body}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <AppDownload />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium uppercase text-primary">{children}</p>;
}

function Phone({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("absolute overflow-hidden rounded-[1.75rem] border-[5px] border-slate-800 bg-slate-900 shadow-2xl shadow-black/50", className)}>
      <Image src={src} alt={alt} width={390} height={844} priority={priority} className="h-auto w-full" sizes="(min-width: 768px) 220px, 40vw" />
    </div>
  );
}

const PAGE_CSS = `
@keyframes rc-float { 0%, 100% { transform: translate3d(0, 0, 0); } 50% { transform: translate3d(0, -24px, 0); } }
.rc-float { animation: rc-float 9s ease-in-out infinite; }
@keyframes rc-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.rc-in { animation: rc-in .45s cubic-bezier(0.22, 1, 0.36, 1); }
@media (prefers-reduced-motion: reduce) { .rc-float, .rc-in { animation: none; } }
`;
