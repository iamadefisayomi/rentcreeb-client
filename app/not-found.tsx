import { Suspense } from "react";
import { Metadata } from "next";
import NotFound from "@/components/NotFound";

export const metadata: Metadata = {
  title: "404 - Page Not Found | RentCreeb INC.",
  description: "The page you are looking for does not exist or has been moved.",
};

/** NotFound reads ?status= (coming-soon redirect), which needs a Suspense boundary. */
export default function Error404() {
  return (
    <Suspense fallback={null}>
      <NotFound />
    </Suspense>
  );
}
