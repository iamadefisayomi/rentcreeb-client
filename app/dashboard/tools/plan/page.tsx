import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { confirmPlanPayment, getPlanPage } from "@/actions/plans";
import MyPlan from "@/sections/PaymentPlan/MyPlan";
import Routes from "@/Routes";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My plan", description: "Your RentCreeb plan, privileges and payments" };

export default async function Page({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const { data: user } = await getCurrentUser();
  if (!user) redirect(Routes.login);

  // Back from Paystack: confirm first so the page shows the new plan straight away.
  const reference = sp.reference || sp.trxref;
  const notice = reference ? await confirmPlanPayment(reference).then((r) => ({ ok: r.success, text: r.message })) : null;

  const res = await getPlanPage();
  if (!res.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{res.message}</p>;
  const { plans, subscription, active, entitlements, history } = res.data;
  return <MyPlan plans={plans} subscription={subscription} active={active} entitlements={entitlements} history={history} verified={!!user.ninVerified} notice={notice} />;
}
