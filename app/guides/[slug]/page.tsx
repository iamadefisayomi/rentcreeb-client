import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import { getGuide } from "@/lib/guides";
import { abs, buildMetadata, SITE } from "@/lib/seo";
import { Markdown, outline } from "@/lib/markdown";
import JsonLd, { breadcrumbs } from "@/components/JsonLd";

export const revalidate = 120;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await getGuide((await params).slug);
  if (!g) return {};
  const m = await buildMetadata({ path: `/guides/${g.slug}`, title: g.seo_title ?? g.title, description: g.description ?? g.excerpt ?? g.title,
    image: g.cover_url, imageAlt: g.cover_alt ?? g.title, noindex: g.noindex, type: "article", publishedTime: g.published_at ?? g.publish_at, modifiedTime: g.updated_at });
  // A guide republished from elsewhere points search engines at the original.
  if (g.canonical_url) m.alternates = { canonical: g.canonical_url };
  return m;
}

const day = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

export default async function GuidePage({ params }: Props) {
  const g = await getGuide((await params).slug);
  if (!g) notFound();
  const toc = outline(g.body_md ?? "");
  const updated = Date.parse(g.updated_at) - Date.parse(g.published_at ?? g.publish_at) > 864e5;
  return (
    <BaseLayout>
      <JsonLd data={[{
        "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description ?? undefined, image: g.cover_url ? [g.cover_url] : undefined,
        datePublished: g.published_at ?? g.publish_at, dateModified: g.updated_at, author: { "@type": "Organization", name: g.author_name, url: SITE },
        publisher: { "@id": `${SITE}/#organization` }, mainEntityOfPage: abs(`/guides/${g.slug}`), articleSection: g.category, keywords: g.tags.join(", ") || undefined,
      }, breadcrumbs([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: g.title, path: `/guides/${g.slug}` }], SITE)]} />
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
        <nav aria-label="Breadcrumb" className="text-[11px] text-slate-500"><Link href="/guides" className="hover:text-primary">Guides</Link> / {g.category.replace(/-/g, " ")}</nav>
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-slate-900">{g.title}</h1>
          <p className="text-[11px] text-slate-500">By {g.author_name} · {day(g.published_at ?? g.publish_at)}{updated ? ` · Updated ${day(g.updated_at)}` : ""}</p>
        </header>
        {g.cover_url ? <Image src={g.cover_url} alt={g.cover_alt ?? ""} width={1200} height={630} priority className="w-full rounded-3xl object-cover" sizes="(min-width: 768px) 768px, 100vw" /> : null}
        {toc.length > 2 ? (
          <nav aria-label="In this guide" className="rounded-3xl border bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">In this guide</h2>
            <ul className="mt-2 flex flex-col gap-1 text-xs">{toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="text-primary hover:underline">{t.text}</a></li>)}</ul>
          </nav>
        ) : null}
        <Markdown source={g.body_md ?? ""} />
        {g.related_paths.length ? (
          <nav aria-label="Related on RentCreeb" className="flex flex-wrap gap-2 border-t pt-4">
            {g.related_paths.map((p) => <Link key={p} href={p} className="rounded-full border px-3 py-1 text-[11px] text-slate-700 hover:border-primary hover:text-primary">{p.replace(/^\//, "").replace(/[-/]/g, " ")}</Link>)}
          </nav>
        ) : null}
      </main>
    </BaseLayout>
  );
}
