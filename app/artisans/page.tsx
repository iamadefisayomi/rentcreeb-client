import { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import { getCategories, searchArtisans } from "@/actions/artisans";
import { Directory } from "@/sections/artisans/Artisans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {alternates: { canonical: "/artisans" },  title: "Hire a trusted artisan", description: "Verified plumbers, electricians, cleaners and more, with protected payments and real reviews." };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const keep = Object.fromEntries(["serviceCode", "area", "q", "verified", "professional", "available", "emergency"].map((k) => [k, q[k]]));
  const [{ artisans }, categories] = await Promise.all([searchArtisans(keep), getCategories()]);
  return <BaseLayout><Directory artisans={artisans} categories={categories} q={keep} /></BaseLayout>;
}
