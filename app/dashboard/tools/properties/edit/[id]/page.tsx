import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getListingForEdit } from "@/actions/listings";
import ListingForm from "@/sections/dashboard/ListingForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit listing" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await getListingForEdit(id);
  if (!r.success) notFound();
  return <ListingForm listing={r.data} />;
}
