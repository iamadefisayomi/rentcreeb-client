import { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import BaseLayout from "@/sections/layout";
import { NEXT_PUBLIC_BASE_URL } from "@/constants";
import { getArtisanPublic } from "@/actions/artisans";
import { Profile } from "@/sections/artisans/Artisans";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await getArtisanPublic((await params).slug);
  const a = d?.artisan; const name = a ? a.businessName || [a.first_name, a.last_name].filter(Boolean).join(" ") : "Artisan";
  return { title: `${name} | RentCreeb artisan`, description: a ? `${a.skill_category ?? "Artisan"} in ${(a.service_areas ?? []).slice(0, 2).join(", ")}. Verified on RentCreeb.` : undefined };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getArtisanPublic(slug);
  if (!data) notFound();
  const shareUrl = `${NEXT_PUBLIC_BASE_URL}/artisans/${data.artisan.slug ?? data.artisan.id}`;
  const qrSvg = await QRCode.toString(shareUrl, { type: "svg", margin: 1, color: { dark: "#242549", light: "#ffffff" } });
  return <BaseLayout><Profile data={data} qrSvg={qrSvg} shareUrl={shareUrl} /></BaseLayout>;
}
