import { getGalleryImages } from "@/actions/properties";
import { HomeSearchBox } from "@/sections/SearchForms/HomeSearchBox";
import GalleryGrid from "./GalleryGrid";

export const revalidate = 300;

export default async function Gallery() {
  const images = await getGalleryImages(30);

  return (
    <div className="mx-auto w-full flex items-center flex-col gap-6 pt-6 pb-10 bg-slate-900">
      <HomeSearchBox />
      <GalleryGrid images={images} />
    </div>
  );
}
