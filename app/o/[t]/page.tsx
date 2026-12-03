import { redirect } from "next/navigation";

/** Short SMS stop link (rentcreeb.com/o/<token>) → the opt-out page. */
export default async function Page({ params }: { params: Promise<{ t: string }> }) {
  const { t } = await params;
  redirect(`/optout?t=${encodeURIComponent(String(t).slice(0, 64))}`);
}
