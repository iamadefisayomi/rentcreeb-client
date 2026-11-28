import { ListingPage, type ListingsProps } from "../../listingPage";

export const maxDuration = 60;

export default function ForRent({ searchParams }: ListingsProps) {
  return <ListingPage listedIn="for-rent" searchParams={searchParams} />;
}
