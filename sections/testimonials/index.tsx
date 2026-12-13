import { getFeaturedReviews } from "@/actions/reviews";
import TestimonialsCarousel from "./TestimonialsCarousel";
import { _testimonials } from "./_testimoanials";

/**
 * "What our users say": real 4–5★ reviews from the backend. Until there are at least three, the site shows the
 * placeholder quotes it shipped with.
 */
export default async function Testimonials({ realOnly = false }: { realOnly?: boolean } = {}) {
  const reviews = await getFeaturedReviews(9);
  // realOnly: show nothing rather than placeholder quotes (used where quotes must be genuine, e.g. About).
  if (realOnly && reviews.length < 3) return null;
  const items = reviews.length >= 3
    ? reviews
    : _testimonials.map(({ id, name, location, rating, feedback }) => ({ id, name, location, rating, feedback }));
  return <TestimonialsCarousel items={items} />;
}
