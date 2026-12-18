import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUndertaking } from "@/actions/guarantors";
import Undertaking from "./Undertaking";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guarantor undertaking", robots: { index: false, follow: false } };

/** A guarantor undertaking a landlord sent from RentCreeb: read it, then sign or decline. Guarantors need no account. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const doc = await getUndertaking(token);
  if (!doc) notFound();
  return <Undertaking doc={doc} token={token} />;
}
