/**
 * Schema.org structured data as JSON-LD. "<" is escaped so text from a listing or article can never close the script
 * tag and inject markup. Only describe what the page visibly shows.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
  const json = JSON.stringify(data).replace(/</g, "\\u003c").split(LS).join("\\u2028").split(PS).join("\\u2029");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export const breadcrumbs = (items: { name: string; path: string }[], site: string) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: `${site}${x.path === "/" ? "" : x.path}` })),
});
