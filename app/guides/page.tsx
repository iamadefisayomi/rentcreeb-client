import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import { getGuides } from "@/lib/guides";
import { buildMetadata, SITE } from "@/lib/seo";
import JsonLd, { breadcrumbs } from "@/components/JsonLd";

export const revalidate = 120;

export async function generateMetadata(): Promise<Metadata> {
  const guides = await getGuides();
  // Until the first guide is published the page is a placeholder: kept out of search.
  return buildMetadata({ path: "/guides", title: "Guides to renting, buying and managing property in Nigeria",
    description: "Practical guides from RentCreeb for tenants, landlords, agents and investors in Nigeria: renting safely, inspections, short-lets, co-tenancy and more.", noindex: !guides.length });
}

const day = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

export default async function GuidesPage() {
  const guides = await getGuides();
  return (
    <BaseLayout>
      <JsonLd data={breadcrumbs([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }], SITE)} />
      <main id="main" className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold text-slate-900">Guides</h1>
          <p className="text-xs text-slate-600">Practical help for renting, buying, hosting and managing property in Nigeria.</p>
        </header>
        {!guides.length ? <p className="text-xs text-slate-600">Our first guides are on their way.</p> : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {guides.map((g) => (
              <li key={g.id} className="overflow-hidden rounded-3xl border bg-white">
                <Link href={`/guides/${g.slug}`} className="flex h-full flex-col">
                  {g.cover_url ? <Image src={g.cover_url} alt={g.cover_alt ?? ""} width={640} height={336} className="aspect-[40/21] w-full object-cover" sizes="(min-width: 640px) 50vw, 100vw" /> : null}
                  <div className="flex flex-col gap-1.5 p-5">
                    <span className="text-[11px] uppercase tracking-wide text-primary">{g.category.replace(/-/g, " ")}</span>
                    <h2 className="text-sm font-semibold text-slate-900">{g.title}</h2>
                    {g.excerpt || g.description ? <p className="text-xs text-slate-600">{g.excerpt ?? g.description}</p> : null}
                    <span className="text-[11px] text-slate-400">{day(g.publish_at)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </BaseLayout>
  );
}
