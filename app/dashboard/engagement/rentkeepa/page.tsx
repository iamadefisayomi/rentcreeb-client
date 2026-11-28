import { Metadata } from "next";
import { getRentKeepa } from "@/actions/rentkeepa";
import RentKeepaDashboard from "./RentKeepaDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "RentKeepa", description: "Your rent goal, savings plan and rent readiness" };

export default async function Page({ searchParams }: { searchParams: Promise<{ deposit?: string }> }) {
  const [{ deposit }, res] = await Promise.all([searchParams, getRentKeepa()]);
  return <RentKeepaDashboard data={res.success ? res.data : null} error={res.success ? null : res.message} returnedFromDeposit={deposit === "1"} />;
}
