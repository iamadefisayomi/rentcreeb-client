import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, CalendarDays, Clock, ExternalLink, MapPin, Wallet } from "lucide-react";
import BaseLayout from "@/sections/layout";
import ApplicationForm from "@/sections/careers/ApplicationForm";
import RoleDescription from "@/sections/careers/RoleDescription";
import { getRole } from "@/lib/careers";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const role = await getRole((await params).id).catch(() => null);
  if (!role) return { title: "Role not found | RentCreeb Careers" };
  return { title: `${role.title} | RentCreeb Careers`, description: role.summary, openGraph: { title: `${role.title} at RentCreeb`, description: role.summary } };
}

/** One open role: full description (public) and the application form (Google sign-in first). */
export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const role = await getRole((await params).id);
  if (!role) notFound();
  const posted = new Date(role.postedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const facts: [typeof MapPin, string][] = [
    [MapPin, `${role.location} · ${role.workplace}`], [Clock, role.type], [Briefcase, role.team], ...(role.salary ? [[Wallet, role.salary] as [typeof MapPin, string]] : []), [CalendarDays, `Posted ${posted}`],
  ];
  // Job posting structured data, so the role can show in job search results.
  const jsonLd = {
    "@context": "https://schema.org", "@type": "JobPosting", title: role.title, description: `${role.summary}\n\n${role.description}`, datePosted: role.postedAt,
    employmentType: role.type.toUpperCase().replace(/-/g, "_"), hiringOrganization: { "@type": "Organization", name: "RentCreeb", sameAs: "https://www.rentcreeb.com" },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: role.location, addressCountry: "NG" } },
    ...(role.workplace === "Remote" ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: "Nigeria" } } : {}),
  };

  return (
    <BaseLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="w-full bg-white">
        <section className="w-full bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950 px-4 py-10 md:py-14">
          <div className="mx-auto flex w-full max-w-8xl flex-col items-start gap-4">
            <Link href="/careers" className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-white"><ArrowLeft className="size-3.5" /> All open roles</Link>
            <h1 className="max-w-3xl text-2xl font-semibold leading-tight text-white md:text-4xl">{role.title}</h1>
            <div className="flex flex-wrap gap-2">
              {facts.map(([Icon, t]) => <span key={t} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-200"><Icon className="size-3.5" />{t}</span>)}
            </div>
            {role.applyUrl
              ? <a href={role.applyUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex h-11 items-center gap-1.5 rounded-md bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90">Apply now <ExternalLink className="size-3.5" /></a>
              : <a href="#apply" className="mt-1 inline-flex h-11 items-center rounded-md bg-primary px-5 text-xs font-medium text-white hover:bg-primary/90 lg:hidden">Apply now</a>}
          </div>
        </section>

        <section className="w-full px-4 py-10 md:py-14">
          <div className="mx-auto grid w-full max-w-8xl items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
            <article className="flex flex-col gap-6">
              <p className="rounded-2xl bg-primary/5 p-5 text-sm leading-relaxed text-slate-700">{role.summary}</p>
              {role.description && <RoleDescription text={role.description} />}
            </article>
            <div id="apply" className="scroll-mt-20 lg:sticky lg:top-24">
              {role.applyUrl ? (
                <div className="flex flex-col gap-3 rounded-2xl border bg-white p-6">
                  <h2 className="text-base font-semibold text-slate-800">Apply for this role</h2>
                  <p className="text-xs text-muted-foreground">Applications for this role are handled on another site.</p>
                  <a href={role.applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-medium text-white hover:bg-primary/90">Continue to apply <ExternalLink className="size-3.5" /></a>
                </div>
              ) : <ApplicationForm roleId={role.id} roleTitle={role.title} />}
            </div>
          </div>
        </section>
      </div>
    </BaseLayout>
  );
}
