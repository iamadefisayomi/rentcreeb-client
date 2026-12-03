import { isLister } from "@/lib/roles";
import { Metadata } from "next";
import { getCurrentUser } from "@/actions/auth";
import { getTransactions } from "@/actions/transactions";
import TransactionsList from "@/sections/transactions/TransactionsList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Transactions", description: "Your payments and activity history" };

export default async function Page() {
  const [{ data: user }, { data: transactions, success, message }] = await Promise.all([getCurrentUser(), getTransactions()]);
  return (
    <div className="flex w-full flex-col gap-3">
      {!success && message ? <p className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">{message}</p> : null}
      <TransactionsList transactions={transactions} role={isLister(user?.role) ? "business" : "personal"} />
    </div>
  );
}
