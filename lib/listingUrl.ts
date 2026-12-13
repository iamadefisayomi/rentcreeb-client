/**
 * Listing addresses that read well in search results and when shared:
 *   /property/2-bedroom-flat-in-yaba-obalende-690acb30-28d7-4edc-ab7f-ddfbd5ec2cbc
 * The words come from the title and area; the listing id at the end is what the page loads, so a renamed listing's
 * old links keep working (the page redirects them to the current address) and two listings never share one.
 */
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ID_AT_END = new RegExp(`(?:^|-)(${UUID})$`, "i");

export function slugWords(...parts: (string | null | undefined)[]) {
  const out: string[] = [];
  for (const part of parts) {
    const words = String(part ?? "")
      .toLowerCase()
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim().split(" ").filter(Boolean);
    // Skip a place already in the title ("… in Yaba" + "Yaba").
    const joined = ` ${out.join(" ")} `;
    if (words.length && joined.includes(` ${words.join(" ")} `)) continue;
    out.push(...words);
  }
  let s = out.join("-");
  if (s.length > 80) s = s.slice(0, 80).replace(/-[^-]*$/, "");
  return s;
}

type ListingLike = { id?: string | null; _id?: string | null; title?: string | null; city?: string | null; area?: string | null };

/** The listing's address on the site. Falls back to /property/<id> when there's no title yet. */
export function propertyPath(p: ListingLike) {
  const id = String(p._id ?? p.id ?? "");
  const words = slugWords(p.title, p.city ?? p.area);
  return `/property/${words ? `${words}-` : ""}${encodeURIComponent(id)}`;
}

/** The listing id at the end of a /property/… segment, or null for older addresses that are only a slug. */
export function idFromPropertySegment(segment: string) {
  return decodeURIComponent(segment).match(ID_AT_END)?.[1]?.toLowerCase() ?? null;
}
