import { Metadata } from "next";
import { getAssistantStatus } from "@/actions/businessTools";
import { AssistantView } from "@/sections/businessTools/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Work assistant", description: "Answers from your own records, drafts, and suggestions you confirm" };

export default async function Page() {
  const r = await getAssistantStatus();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-slate-800">Work assistant</h1>
      {r.success ? <AssistantView status={r.data} /> : <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{r.message}</p>}
    </div>
  );
}
