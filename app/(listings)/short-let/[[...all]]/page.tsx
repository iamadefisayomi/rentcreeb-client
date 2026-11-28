import { ListingPage, type ListingsProps } from "../../listingPage";

export const maxDuration = 60;

export default function ShortLet({ searchParams }: ListingsProps) {
  return <ListingPage listedIn="short-let" searchParams={searchParams} />;
}
