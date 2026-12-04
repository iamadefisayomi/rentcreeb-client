import { redirect } from "next/navigation";

/** Short listing links (rentcreeb.com/p/<id>, printed on To-Let posters and older shares) → the listing page. */
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const k = typeof sp.k === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(sp.k) ? `?k=${sp.k}` : "";
  redirect(`/property/${encodeURIComponent(String(id).slice(0, 120))}${k}`);
}
