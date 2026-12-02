import { Metadata } from "next";
import { getMyApplications, getMyDocuments } from "@/actions/tenant";
import { getPropertyById } from "@/actions/properties";
import { ApplyForm } from "@/sections/tenant/Tenant";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Apply to rent", description: "Send a rental application" };

export default async function Page({ searchParams }: { searchParams: Promise<{ property?: string }> }) {
  const { property } = await searchParams;
  if (!property) return <p className="rounded-2xl border bg-white p-4 text-xs text-muted-foreground">Choose a property first: open a rental listing and tap “Apply to rent”.</p>;
  const [p, docs, apps] = await Promise.all([getPropertyById(property).catch(() => null), getMyDocuments(), getMyApplications()]);
  const data = (p as any)?.data;
  if (!data) return <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">That property isn’t available.</p>;
  const eligible = docs.filter((d: any) => ["id", "employment_letter", "proof_of_income", "bank_statement", "reference", "guarantor", "letter", "other"].includes(d.category));
  return <ApplyForm property={{ id: data._id, title: data.title }} documents={eligible} consentText={apps.success ? apps.data.consentText : ""} />;
}
