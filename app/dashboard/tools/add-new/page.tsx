import { Metadata } from "next";
import ListingForm from "@/sections/dashboard/ListingForm";

export const metadata: Metadata = { title: "Add a property", description: "List a property on RentCreeb" };

export default function Page() {
  return <ListingForm />;
}
