"use client"

import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

/**
 * Star rating. Read-only when there is no setValue (an image with a text alternative for screen readers);
 * otherwise a group of named, 24px+ buttons ("Rate 3 out of 5") that report which one is chosen.
 */
export default function Rating ({length=5, className, fill, value, setValue}: {length?: number, className?: string, fill?: string, value?: number, setValue?: (v: number) => void}) {
    const star = (index: number) => (
        <Star
            aria-hidden
            fill={ value && index+1 <= value ? "currentColor" : fill || 'currentColor'}
            className={cn("w-4 h-4 text-yellow-400", className)}
        />
    );
    if (!setValue) {
        return (
            <div className="w-fit flex items-center gap-[2px]" role="img" aria-label={value ? `Rated ${value} out of ${length}` : `${length} star rating`}>
                {Array.from({length}).map((_, index) => <span key={index}>{star(index)}</span>)}
            </div>
        );
    }
    return (
        <div className="w-fit flex items-center gap-[2px]" role="group" aria-label="Rating">
            {
                Array.from({length}).map((_, index) => (
                    <button key={index} type="button" onClick={() => setValue(index+1)} aria-label={`Rate ${index+1} out of ${length}`} aria-pressed={value === index+1}
                        className="flex min-h-6 min-w-6 items-center justify-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                        {star(index)}
                    </button>
                ))
            }
        </div>
    )
}
