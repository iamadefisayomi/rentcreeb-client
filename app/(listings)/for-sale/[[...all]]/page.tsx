import { ListingPage, type ListingsProps } from "../../listingPage";

export const maxDuration = 60;

export default function ForSale({ searchParams }: ListingsProps) {
  return <ListingPage listedIn="for-sale" searchParams={searchParams} />;
}
