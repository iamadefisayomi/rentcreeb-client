import { Metadata } from "next";
import { getReferrals } from "@/actions/growth";
import { ReferEarn } from "@/sections/growth/Growth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Refer & earn", description: "Invite friends and earn boost credits" };

export default async function Page() {
  const d = await getReferrals();
  if (!d) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">Could not load your referrals.</p>;
  return <ReferEarn data={d} />;
}
