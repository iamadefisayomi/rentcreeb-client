import { Suspense } from "react";
import AboutPage from "@/sections/about-us/AboutPage";
import TestimonialSlider from "@/sections/testimonials";

export default function About() {
  return (
    <AboutPage
      testimonials={
        <Suspense fallback={null}>
          <TestimonialSlider realOnly />
        </Suspense>
      }
    />
  );
}
