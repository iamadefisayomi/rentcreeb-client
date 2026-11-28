
import GlobalProperties from "@/sections/about-us/GlobalProperties";
import SignatureFeature from "@/sections/about-us/SignatureFeature";
import ExploreGallery from "@/sections/home/ExploreGallery";
import TestimonialSlider from "@/sections/testimonials";
import Team from "@/sections/about-us/Team";
import { Suspense } from "react";



export default function About () {

    return (
        <div className="w-full flex flex-col">
            <GlobalProperties />
            <SignatureFeature />
            <Suspense fallback={<div className="min-h-[40vh]" />}>
                <ExploreGallery />
            </Suspense>
            <Suspense fallback={<div className="w-full bg-slate-100 md:h-[80vh]" />}>
                <TestimonialSlider />
            </Suspense>
            <Team />
        </div>
    )
}