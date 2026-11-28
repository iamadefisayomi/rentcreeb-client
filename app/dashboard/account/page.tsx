import { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountInformation from "@/sections/dashboard/AccountInformation";
import { getCurrentUser } from "@/actions/auth";
import { getVerification } from "@/actions/verification";
import { BetterAuthUser } from "@/types/betterAuthType";
import Routes from "@/Routes";
import { ProfileStrength, strengthItems, VerificationSummary } from "./Verification";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account - Profile", description: "Manage your profile and identity verification" };

export default async function Page() {
  const [{ data: user }, v] = await Promise.all([getCurrentUser(), getVerification()]);
  if (!user) redirect(Routes.login);
  const verified = !!user.ninVerified || (v.success && v.data.ninVerified);
  const inReview = v.success && v.data.inReview;

  return (
    <div className="flex w-full flex-col gap-4">
      <VerificationSummary verified={verified} inReview={inReview} />
      <ProfileStrength items={strengthItems(user, verified)} />
      <AccountInformation title="account information" user={user as BetterAuthUser} />
    </div>
  );
}
