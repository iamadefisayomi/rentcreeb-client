import { Metadata } from "next";
import BaseLayout from "@/sections/layout";
import { getPartners } from "@/actions/growth";
import { Partners } from "@/sections/growth/Growth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {alternates: { canonical: "/partners" },  title: "Partner services", description: "Vetted moving, cleaning, internet, insurance, legal and valuation partners." };

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category = "" } = await searchParams;
  return <BaseLayout><Partners partners={await getPartners(category || undefined)} category={category} /></BaseLayout>;
}
