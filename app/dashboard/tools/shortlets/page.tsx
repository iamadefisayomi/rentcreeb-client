import { Metadata } from "next";
import { hostBookings, hostShortlets, hostSummary } from "@/actions/shortlets";
import Hosting from "@/sections/shortlets/Hosting";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hosting", description: "Shortlet requests, calendar and payouts" };

export default async function Page() {
  const [l, b, s] = await Promise.all([hostShortlets(), hostBookings(), hostSummary()]);
  return <Hosting listings={l.success ? l.data.listings : []} payoutAccount={l.success ? l.data.payoutAccount : true} bookings={b.success ? b.data : []} summary={s.success ? s.data : null} error={l.success ? null : l.message} />;
}
