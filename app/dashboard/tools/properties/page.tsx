import { Metadata } from "next";
import { getMyListings } from "@/actions/listings";
import MyListings from "@/sections/dashboard/MyListings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My properties", description: "Manage your RentCreeb listings" };

export default async function Page() {
  const r = await getMyListings();
  return <MyListings listings={r.success ? r.data : []} error={r.success ? undefined : r.message} />;
}
