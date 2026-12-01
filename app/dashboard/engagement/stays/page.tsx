import { Metadata } from "next";
import { myStays } from "@/actions/shortlets";
import MyStays from "@/sections/shortlets/MyStays";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My stays", description: "Your shortlet bookings" };

export default async function Page({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const [{ paid }, res] = await Promise.all([searchParams, myStays()]);
  return <MyStays stays={res.success ? res.data : []} error={res.success ? null : res.message} justPaid={paid === "1"} />;
}
