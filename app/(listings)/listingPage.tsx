import { getUserFavourites } from "@/actions/favourites";
import { getProperties } from "@/actions/properties";
import ClientListProperties from "@/sections/property/clientListProperties";
import type { SearchPropertySchemaType } from "@/sections/SearchForms/formSchemas";
import { LandingLinks, type Landing } from "./landing";

export type ListingsProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Shared body of /for-rent, /for-sale and /short-let and their landing pages: filters from the address and the query string. */
export async function ListingPage({ listedIn, searchParams, landing }: ListingsProps & { listedIn: "for-rent" | "for-sale" | "short-let"; landing: Landing }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(params.limit) || 20));

  const filters = Object.fromEntries(
    Object.entries(params).filter(([key, v]) => !["page", "limit", "listedIn", "listenIn"].includes(key) && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0)),
  ) as Partial<SearchPropertySchemaType>;

  // Independent requests: run them together instead of one after the other.
  const [favs, { properties, total }] = await Promise.all([
    getUserFavourites().then((r) => r.data ?? []),
    getProperties({ filters: { ...filters, ...landing.filters, listedIn } as any, page, limit }),
  ]);

  return (
    <>
      <ClientListProperties initialProperties={properties} initialPage={page} favs={favs} limit={limit} total={total} />
      <LandingLinks l={landing} />
    </>
  );
}
