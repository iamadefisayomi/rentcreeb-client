import { isLister } from "@/lib/roles";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { getTransaction } from "@/actions/transactions";
import TransactionDetails from "@/sections/transactions/TransactionDetails";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Transaction Details", description: "Payment details and receipt" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ data: user }, { data: t }] = await Promise.all([getCurrentUser(), getTransaction(id)]);
  if (!t) notFound();
  return <TransactionDetails t={t} role={isLister(user?.role) ? "business" : "personal"} />;
}
