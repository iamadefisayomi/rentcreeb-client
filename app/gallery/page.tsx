import Link from "next/link";
import { Map as MapIcon } from "lucide-react";
import { getGalleryImages } from "@/actions/properties";
import Routes from "@/Routes";
import GalleryGrid from "./GalleryGrid";

export const revalidate = 300;

export default async function Gallery() {
  const images = await getGalleryImages(60);
  const homes = new Set(images.map((i) => i.listingId).filter(Boolean)).size;

  return (
    <div className="w-full bg-slate-950">
      <section className="relative overflow-hidden px-4 pb-8 pt-10 md:pb-10 md:pt-14">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-32 size-96 rounded-full bg-primary/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative mx-auto flex w-full max-w-8xl flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-2xl flex-col gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-400">Gallery</p>
            <h1 className="text-2xl font-semibold text-white md:text-3xl">Real homes, real photos.</h1>
            <p className="text-xs leading-relaxed text-slate-400">
              {homes > 0
                ? <>{images.length} photos from {homes} homes listed on RentCreeb right now. Open a photo to see the home, its price and where it is.</>
                : <>Photos from homes on RentCreeb. Open a photo to see more.</>}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={Routes.rent} className="rounded-full bg-white px-4 py-2 text-[11px] font-semibold text-slate-900 hover:bg-slate-100">Browse homes</Link>
            <Link href={Routes.map} className="flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-[11px] font-semibold text-white hover:bg-white/10">
              <MapIcon aria-hidden className="size-3.5" />Map search
            </Link>
          </div>
        </div>
      </section>
      <div className="mx-auto w-full max-w-8xl px-4 pb-16">
        <GalleryGrid images={images} />
      </div>
    </div>
  );
}
