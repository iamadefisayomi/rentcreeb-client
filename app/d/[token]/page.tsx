import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSharedDoc } from "@/actions/bizDocs";
import SharedDoc from "./SharedDoc";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quote / invoice", robots: { index: false, follow: false } };

/** A quote or invoice someone sent from RentCreeb: view, print / save as PDF, accept or decline a quote. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const doc = await getSharedDoc(token);
  if (!doc) notFound();
  return <SharedDoc doc={doc} token={token} />;
}
