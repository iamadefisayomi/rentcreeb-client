import type { Metadata } from "next";
import { ListingPage } from "../../listingPage";
import { landingMetadata, resolveLanding } from "../../landing";

export const maxDuration = 60;

type Props = { params: Promise<{ all?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return landingMetadata(await resolveLanding("for-rent", (await params).all), await searchParams);
}

export default async function ForRent({ params, searchParams }: Props) {
  return <ListingPage listedIn="for-rent" searchParams={searchParams} landing={await resolveLanding("for-rent", (await params).all)} />;
}
