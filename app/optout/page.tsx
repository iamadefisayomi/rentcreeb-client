import { Metadata } from "next";
import { getOptoutInfo } from "@/actions/businessTools";
import { OptoutView } from "@/sections/businessTools/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stop messages", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = String((await searchParams).t ?? "");
  const info = t ? await getOptoutInfo(t) : null;
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold text-slate-800">Stop messages</h1>
      {info ? <OptoutView t={t} sender={info.sender} channel={info.channel} /> : <p className="text-sm text-slate-600">This link isn’t valid. If you keep getting unwanted messages, contact RentCreeb support.</p>}
    </main>
  );
}
