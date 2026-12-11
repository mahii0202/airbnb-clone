import type { Metadata } from "next";
import { DM_Sans, Inter, Manrope, Nunito_Sans, Plus_Jakarta_Sans, Poppins } from "next/font/google";

import { APP_NAME } from "@/config/site";

export const metadata: Metadata = { title: "Font comparison", robots: { index: false } };

// Candidates for the app font, each rendering the same Airbnb-style samples so they can be
// compared side by side. Only this page loads them; the app font is set in app/fonts.ts.
const nunito = Nunito_Sans({ subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const inter = Inter({ subsets: ["latin"], weight: ["400", "600", "700", "800"] });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "600", "700", "800"] });

const FONTS = [
  { name: "Nunito Sans (current)", className: nunito.className },
  { name: "Poppins", className: poppins.className },
  { name: "DM Sans", className: dmSans.className },
  { name: "Plus Jakarta Sans", className: jakarta.className },
  { name: "Inter", className: inter.className },
  { name: "Manrope", className: manrope.className },
];

export default function FontsPage() {
  return (
    <main className="mx-auto grid max-w-7xl gap-8 p-10 md:grid-cols-2 xl:grid-cols-3">
      {FONTS.map(({ name, className }) => (
        <section key={name} className={`${className} rounded-xl border border-line p-6 text-ink`}>
          <p className="mb-4 font-mono text-xs text-grey">{name}</p>
          <p className="text-[22px] font-extrabold tracking-tight text-rausch">
            {APP_NAME.toLowerCase()}
          </p>
          <h1 className="mt-4 text-[26px] leading-[30px] font-semibold">
            Sea-facing villa with a private pool
          </h1>
          <p className="mt-1 text-base">Entire villa in Goa, India</p>
          <p className="text-base text-grey">6 guests · 3 bedrooms · 4 beds · 3 baths</p>
          <div className="mt-4 text-[15px] leading-5">
            <div className="flex justify-between">
              <span className="font-semibold">Flat in Hauz Khas</span>
              <span>★ 4.92</span>
            </div>
            <p className="text-grey">Sunlit studio near the deer park</p>
            <p>
              <span className="font-semibold underline">₹14,469</span> for 2 nights
            </p>
          </div>
          <div className="mt-4 rounded-xl border border-line p-4 shadow-card">
            <p className="text-[22px] font-semibold">
              ₹7,200 <span className="text-base font-normal">night</span>
            </p>
            <button className="btn-brand mt-3 w-full rounded-lg py-3.5 text-base">Reserve</button>
            <p className="mt-2 text-center text-sm">You won&apos;t be charged yet</p>
          </div>
        </section>
      ))}
    </main>
  );
}
