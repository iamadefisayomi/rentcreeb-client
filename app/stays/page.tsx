import { Metadata } from "next";
import { searchShortlets } from "@/actions/shortlets";
import StaysSearch from "@/sections/shortlets/StaysSearch";
import BaseLayout from "@/sections/layout";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  alternates: { canonical: "/stays" },
  title: "Shortlets: furnished stays by the night",
  description: "Find and book verified furnished apartments, studios and homes for nightly, weekly and monthly stays.",
};

type SP = Promise<Record<string, string | undefined>>;
export default async function StaysPage({ searchParams }: { searchParams: SP }) {
  const p = await searchParams;
  const query = { q: p.q, checkIn: p.checkIn, checkOut: p.checkOut, guests: p.guests, minPrice: p.minPrice, maxPrice: p.maxPrice, beds: p.beds, instant: p.instant, sort: p.sort, page: p.page };
  const res = await searchShortlets(query);
  return <BaseLayout><StaysSearch params={query} results={res.success ? res.data : { shortlets: [], total: 0, hasMore: false }} error={res.success ? null : res.message} /></BaseLayout>;
}
