import { Metadata } from "next";
import Reviews from "./Reviews";
import { getDashboardReviews } from "@/actions/reviews";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reviews", description: "Reviews you received or wrote" };

export default async function Page() {
  const { data, summary, canReply, success, message } = await getDashboardReviews();
  if (!success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{message}</p>;
  return <Reviews reviews={data} summary={summary} canReply={canReply} />;
}
