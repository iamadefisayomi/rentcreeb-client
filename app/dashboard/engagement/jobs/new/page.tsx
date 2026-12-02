import { Metadata } from "next";
import { getCategories } from "@/actions/artisans";
import { PostJobForm } from "@/sections/artisans/Jobs";

export const metadata: Metadata = { title: "Post a job", description: "Get quotes from verified artisans" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  return <PostJobForm categories={await getCategories()} preset={{ artisanId: q.artisanId, artisanName: q.artisanName, serviceId: q.serviceId, serviceCode: q.serviceCode }} />;
}
