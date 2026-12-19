import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSignable } from "@/actions/agreementDocs";
import SignAgreement from "./SignAgreement";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Agreement to sign", robots: { index: false, follow: false } };

/** An agreement someone sent from RentCreeb to a party without an account: read it, then sign or decline. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const doc = await getSignable(token);
  if (!doc) notFound();
  return <SignAgreement doc={doc} token={token} />;
}
