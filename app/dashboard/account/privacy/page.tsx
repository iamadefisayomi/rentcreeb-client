import { Metadata } from "next";
import PrivacyData from "@/sections/dashboard/PrivacyData";
import { getPrivacyPrefs } from "@/actions/privacy";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Account - Privacy & data",
  description: "Your consent choices, a copy of your data and deleting your account",
};

export default async function Page() {
  const p = await getPrivacyPrefs();
  return <PrivacyData initial={p.success ? p.data : null} />;
}
