import { Metadata } from "next";
import Link from "next/link";

/** Figma "Maintenance Mode" (Section 7). Shown by proxy.ts while the RentCreeb backend is in maintenance mode. */
export const metadata: Metadata = { robots: { index: false, follow: true }, title: "Maintenance Mode", description: "RentCreeb is being improved. Please visit us again shortly." };

// The illustration is the design's own vector pieces, placed exactly as in Figma (percent insets of a 500×500 box).
const PARTS: [file: string, inset: string, outer?: string][] = [
  ["part-0.svg", "11% 5.73% 19.12% 5.8%"],
  ["part-1.svg", "62.67% 42.63% 19.3% 41.56%"],
  ["part-2.svg", "26.52% 14.96% 29.64% 13.89%"],
  ["part-3.svg", "26.52% 14.96% 38.25% 13.89%"],
  ["part-4.svg", "28.9% 17.74% 40.65% 16.67%"],
  ["part-5.svg", "38.14% 43.43% 49.89% 42.35%"],
  ["part-6.svg", "30.43% 77.83% 68.59% 17.6%"],
  ["part-7.svg", "30.08% 18.75% 68.59% 28.07%"],
  ["part-8.svg", "80.03% 38.04% 19.3% 36.97%"],
  ["part-9.svg", "65.17% 53.58% 26.01% 29.88%", "-1.35% -0.72%"],
  ["part-10.svg", "67.03% 58.52% 27.87% 34.82%"],
  ["part-11.svg", "44.09% 60.01% 39.19% 8.67%", "-0.71% -0.38%"],
  ["part-12.svg", "20.54% 12.3% 62.75% 56.37%", "-0.71% -0.38%"],
  ["part-13.svg", "16.66% 62.59% 72.81% 17.69%", "-1.13% -0.61%"],
  ["part-14.svg", "19.03% 69.1% 75.18% 24.2%", "-5.84% -5.06%"],
  ["part-15.svg", "47.68% 7.12% 10.87% 64.69%", "-0.29% 0 0 0"],
];

export default function Maintenance() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#fcfdfe] px-4 py-10">
      <div className="flex w-full max-w-[673px] flex-col items-center gap-8">
        <div className="relative aspect-square w-full max-w-[500px] overflow-hidden" role="img" aria-label="Someone repairing a computer">
          {PARTS.map(([file, inset, outer]) => (
            <div key={file} className="absolute" style={{ inset }}>
              {outer ? (
                <div className="absolute" style={{ inset: outer }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="" src={`/maintenance/${file}`} className="block size-full max-w-none" />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="" src={`/maintenance/${file}`} className="absolute inset-0 block size-full max-w-none" />
              )}
            </div>
          ))}
          <p className="absolute whitespace-nowrap font-[Inter,sans-serif] text-[5.82px] text-[#2e62ff]" style={{ inset: "29.91% 67.94% 68.69% 28.86%" }}>www.</p>
        </div>

        <div className="flex w-full flex-col items-center gap-16">
          <div className="flex flex-col items-center gap-9 text-center">
            <h1 className="text-[40px] font-semibold leading-[1.2] tracking-[-1.28px] text-[#1c1d38] md:text-[64px]">Maintenance Mode!!!</h1>
            <p className="text-[16px] font-medium tracking-[-0.4px] text-[#5e6187] md:text-[20px]">
              We are currently working on making some improvements
              <br />
              to give you better user experience.
              <br />
              <br />
              Please visit us again shortly.
            </p>
          </div>
          <Link href="/" className="flex h-[56px] items-center justify-center rounded-[16px] bg-[#2e62ff] px-8 text-[16px] font-medium tracking-[-0.32px] text-[#fcfdfe] hover:bg-[#2e62ff]/90">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
