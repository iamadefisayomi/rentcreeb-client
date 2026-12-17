"use client"

import Link from "next/link";
import {
  AlertTriangle, ArrowRight, Briefcase, ChevronDown, Gavel, Handshake, HelpCircle, Instagram, Linkedin, Mail, MapPin,
  MessageSquareWarning, Phone, ShieldAlert, type LucideIcon,
} from "lucide-react";
import Reveal from "@/components/Reveal";
import ContactUsForm from "@/sections/contact-us/contactForm";
import { _faqQuestions } from "@/sections/faq/_faqQuestions";
import { isHiddenHref, useSiteConfig } from "@/contexts/SiteConfig";
import { useAuth } from "@/hooks/useAuth";
import Routes from "@/Routes";

/** Common questions answered right here (wording from the FAQ page). */
const QUICK_ANSWERS = [3, 4, 5, 7].map((i) => _faqQuestions[i]).filter(Boolean);

export default function Contact() {
  const site = useSiteConfig();
  const { user } = useAuth();
  const visible = (href: string) => !isHiddenHref(href, site.hiddenPages);
  const email = site.contact.email || "hello@rentcreeb.com";
  const phone = site.contact.phone;
  const address = site.contact.address;

  // Problems with a booking, payment or person go through a tracked case once signed in.
  const caseHref = user ? "/dashboard/engagement/complaints" : Routes.login;
  const ROUTES: { icon: LucideIcon; title: string; body: string; href: string; cta: string }[] = [
    { icon: MessageSquareWarning, title: "A problem with a booking, payment or person", body: "Open a case with a reference number and track it to the end.", href: caseHref, cta: user ? "Open a case" : "Sign in to open a case" },
    { icon: ShieldAlert, title: "A suspicious listing or agent", body: "Use Report on the listing, or open a case, and we'll investigate.", href: caseHref, cta: "Report it" },
    { icon: Gavel, title: "Legal help", body: "Tenancy agreements, disputes, notices and title checks.", href: "/legal", cta: "Legal services" },
    { icon: Handshake, title: "Partnerships", body: "Offer moving, cleaning, insurance or other services to RentCreeb users.", href: "/partners", cta: "Partner services" },
    { icon: Briefcase, title: "Work with us", body: "See how we work and send a general application.", href: "/careers", cta: "Careers" },
    { icon: HelpCircle, title: "Quick answers", body: "Payments, listings, inspections, accounts and more.", href: "/faq", cta: "Read the FAQ" },
  ];
  const routes = ROUTES.filter((r) => visible(r.href));

  const socials = [
    { key: "instagram", label: "Instagram", icon: Instagram },
    { key: "linkedin", label: "LinkedIn", icon: Linkedin },
  ] as const;

  return (
    <div className="w-full bg-slate-50">
      {/* ── Hero ── */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-slate-950 to-slate-900 px-4 pb-32 pt-14 md:pb-40 md:pt-20">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto flex w-full max-w-8xl flex-col items-start gap-4">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-blue-300">
              <span className="size-1.5 rounded-full bg-blue-400" /> Contact RentCreeb
            </p>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">How can we help?</h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300">
              Questions, feedback, partnerships or a problem with a booking: send us a message, or pick the fastest route below.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Details + form ── */}
      <section className="relative z-10 -mt-24 w-full px-4 md:-mt-28">
        <div className="mx-auto grid w-full max-w-8xl gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="flex flex-col gap-4">
            <div className="relative flex flex-col gap-5 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-blue-700 p-6 text-white shadow-xl shadow-primary/20 md:p-8">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-white/10 blur-2xl" />
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-semibold">Reach us directly</h2>
                <p className="text-xs text-blue-100">We read every message.</p>
              </div>
              <ul className="flex flex-col gap-3 text-xs">
                <ContactRow icon={Mail} label="Email" value={email} href={`mailto:${email}`} />
                {phone && <ContactRow icon={Phone} label="Phone" value={phone} href={`tel:${phone.replace(/[^\d+]/g, "")}`} />}
                {address && <ContactRow icon={MapPin} label="Office" value={address} />}
              </ul>
              {/* Team inboxes for specific requests */}
              <ul className="grid gap-1.5 border-t border-white/15 pt-4 text-[11px] text-blue-100">
                {[["Support", "support@rentcreeb.com"], ["Billing", "billings@rentcreeb.com"], ["Partnerships", "partners@rentcreeb.com"], ["Press", "press@rentcreeb.com"], ["Report a scam", "trust@rentcreeb.com"], ["Privacy", "privacy@rentcreeb.com"]].map(([k, v]) => (
                  <li key={v} className="flex justify-between gap-3"><span>{k}</span><a href={`mailto:${v}`} className="font-medium text-white hover:underline">{v}</a></li>
                ))}
              </ul>
              {socials.some((s) => site.socials[s.key]) && (
                <div className="flex gap-2 border-t border-white/15 pt-4">
                  {socials.filter((s) => site.socials[s.key]).map(({ key, label, icon: Icon }) => (
                    <a key={key} href={site.socials[key]} target="_blank" rel="noopener noreferrer" aria-label={`RentCreeb on ${label} (opens in a new tab)`}
                      className="flex size-9 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25">
                      <Icon aria-hidden className="size-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-start gap-3 rounded-3xl border border-rose-200 bg-rose-50 p-5">
              <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0 text-rose-600" />
              <p className="text-[11px] leading-relaxed text-rose-900">
                <span className="font-semibold">Is someone in danger?</span> Call <a href="tel:112" className="font-semibold underline underline-offset-2">112</a> first.
                RentCreeb can&apos;t respond to emergencies.
              </p>
            </div>

            <div className="hidden flex-col gap-4 rounded-3xl border bg-white p-6 lg:flex">
              <h2 className="text-sm font-semibold text-slate-900">What happens next</h2>
              <ol className="flex flex-col gap-4">
                {[
                  ["We confirm by email", "You get a copy of your message straight away, so you know it arrived."],
                  ["The right person replies", "Your topic sends it to the team that can help, and they reply by email."],
                  ["Cases stay on record", "Problems with a booking or payment get a case reference you can follow in your dashboard."],
                ].map(([t, b], i) => (
                  <li key={t} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">{i + 1}</span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-slate-900">{t}</span>
                      <span className="text-[11px] leading-relaxed text-muted-foreground">{b}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <ContactUsForm />
          </Reveal>
        </div>
      </section>

      {/* ── Fastest routes ── */}
      {routes.length > 0 && (
        <section className="w-full px-4 py-16 md:py-20">
          <div className="mx-auto flex w-full max-w-8xl flex-col gap-6">
            <Reveal className="flex flex-col gap-2">
              <p className="text-xs font-medium uppercase text-primary">The fastest route</p>
              <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Get to the right place first time.</h2>
            </Reveal>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {routes.map(({ icon: Icon, title, body, href, cta }, i) => (
                <Reveal as="li" key={title} delay={(i % 3) * 80}>
                  <Link href={href} className="group flex h-full flex-col gap-3 rounded-2xl border bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icon aria-hidden className="size-5" /></span>
                    <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">{body}</p>
                    <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-medium text-primary">{cta} <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-1" /></span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Quick answers ── */}
      <section className="w-full bg-white px-4 py-16 md:py-20">
        <div className="mx-auto grid w-full max-w-8xl gap-8 md:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase text-primary">Before you write</p>
            <h2 className="text-2xl font-semibold text-slate-900 md:text-3xl">Common questions</h2>
            {visible("/faq") && (
              <Link href="/faq" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline">
                See all questions <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            )}
          </Reveal>
          <div className="flex flex-col gap-2">
            {QUICK_ANSWERS.map(({ question, answer }, i) => (
              <Reveal key={question} delay={i * 70}>
                <details className="group rounded-2xl border bg-slate-50/60 px-5 py-4 open:bg-white open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xs font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pt-3 text-[11px] leading-relaxed text-slate-600">{answer}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactRow({ icon: Icon, label, value, href }: { icon: LucideIcon; label: string; value: string; href?: string }) {
  const inner = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15"><Icon aria-hidden className="size-4" /></span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[10px] uppercase tracking-wide text-blue-100">{label}</span>
        <span className="break-words font-medium">{value}</span>
      </span>
    </>
  );
  return (
    <li>
      {href ? <a href={href} className="flex items-center gap-3 rounded-xl underline-offset-4 hover:underline">{inner}</a> : <div className="flex items-start gap-3">{inner}</div>}
    </li>
  );
}
