import { Metadata } from "next";
import ChangePassword from "@/sections/dashboard/password";
import TwoFactorSettings from "@/sections/dashboard/TwoFactorSettings";
import { getTwoFactorStatus } from "@/actions/twoFactor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Account - Password & security",
  description: "Change your password and turn on two-factor authentication",
};

export default async function Page() {
  const tf = await getTwoFactorStatus();
  return (
    <div className="flex w-full flex-col gap-4">
      <ChangePassword />
      <TwoFactorSettings initial={tf.success ? tf.data : null} />
    </div>
  );
}
