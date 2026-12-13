import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { confirmPlanPayment, getPlanPage, type Audience } from "@/actions/plans";
import MyPlan from "@/sections/PaymentPlan/MyPlan";
import { audiencesFor } from "@/lib/plans";
import Routes from "@/Routes";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Plan & billing", description: "Your RentCreeb plan, limits, upgrades and payments" };

export default async function Page({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string; audience?: string }> }) {
  const sp = await searchParams;
  const { data: user } = await getCurrentUser();
  if (!user) redirect(Routes.login);
  const tabs = audiencesFor((user as any).backendRole);
  if (!tabs.length) return <p className="rounded-2xl border bg-white p-5 text-xs text-muted-foreground">Renting on RentCreeb is free, so there&apos;s no plan to manage.</p>;
  const audience = (tabs.includes(sp.audience as Audience) ? sp.audience : tabs[0]) as Audience;

  // Back from Paystack: confirm first so the page shows the new plan straight away.
  const reference = sp.reference || sp.trxref;
  const notice = reference ? await confirmPlanPayment(reference).then((r) => ({ ok: r.success, text: r.message })) : null;

  const res = await getPlanPage(audience);
  if (!res.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{res.message}</p>;
  const { plans, subscription, active, entitlements, history } = res.data;
  return <MyPlan audience={audience} tabs={tabs} plans={plans} subscription={subscription} active={active} entitlements={entitlements} history={history} verified={!!user.ninVerified} notice={notice} />;
}
