import { Metadata } from "next";
import { getSocial } from "@/actions/social";
import { SocialsType } from "@/sections/dashboard/formSchemas";
import SocialsComponent from "@/sections/dashboard/Socials";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account - Social Profiles", description: "Manage the social profiles shown on your RentCreeb profile" };

export default async function Page() {
  const { userId: _id, ...socials } = ((await getSocial()).data ?? {}) as SocialsType & { userId?: string };
  return <SocialsComponent socials={socials} />;
}
