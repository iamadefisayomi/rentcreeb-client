import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { getProfessionalDetails } from "@/actions/professional";
import { listDocuments } from "@/actions/documents";
import ProfessionalDetailsForm from "@/sections/dashboard/professionalDetails";
import BusinessDocuments from "@/sections/dashboard/BusinessDocuments";
import Routes from "@/Routes";
import { getUserTrust } from "@/actions/trust";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Professional details", description: "Your agency, licence, location, bio and business documents" };

export default async function Page() {
  const [{ data: user }, res, docs] = await Promise.all([getCurrentUser(), getProfessionalDetails(), listDocuments()]);
  if (!user) redirect(Routes.login);
  // Business verification badge status (migration 048).
  const trust = await getUserTrust(String((user as any).id ?? (user as any)._id ?? ''));
  const business = trust?.levels.find((l) => l.key === 'business') ?? null;
  if (!res.success) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{res.message}</p>;
  return (
    <div className="flex w-full flex-col gap-4">
      <ProfessionalDetailsForm details={res.data} name={user.name} avatar={user.image ?? null} />
      <BusinessDocuments initial={docs.success ? docs.data : []} business={business} />
    </div>
  );
}
