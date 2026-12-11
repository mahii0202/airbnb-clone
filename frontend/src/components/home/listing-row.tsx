"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ListingCard } from "@/components/listing/listing-card";
import type { Schemas } from "@/lib/api/client";

/** One home-page row: a heading that links to the full search, and a sideways carousel. */
export function ListingRow({
  title,
  href,
  stay,
  listings,
}: {
  title: string;
  href: string;
  stay: string;
  listings: Schemas["ListingCard"][];
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  // Only show the arrows when the row is wider than the screen.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setOverflows(el.scrollWidth > el.clientWidth + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scroll = (direction: 1 | -1) =>
    scroller.current?.scrollBy({
      left: direction * scroller.current.clientWidth,
      behavior: "smooth",
    });

  const arrow =
    "flex size-8 items-center justify-center rounded-full border border-line-soft bg-wash hover:shadow-card disabled:opacity-40";

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between">
        <Link href={href} className="group flex items-center gap-2">
          <h2 className="text-[22px] leading-7 font-semibold">{title}</h2>
          <span className="flex size-8 items-center justify-center rounded-full bg-wash group-hover:bg-line-soft">
            <ArrowRight className="size-4" strokeWidth={2.5} />
          </span>
        </Link>
        <div className={overflows ? "hidden gap-2 md:flex" : "hidden"}>
          <button aria-label="Scroll left" onClick={() => scroll(-1)} className={arrow}>
            <ChevronLeft className="size-4" />
          </button>
          <button aria-label="Scroll right" onClick={() => scroll(1)} className={arrow}>
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div
        ref={scroller}
        className="grid snap-x snap-mandatory [scrollbar-width:none] auto-cols-[calc((100%-16px)/2)] grid-flow-col gap-4 overflow-x-auto md:auto-cols-[calc((100%-48px)/4)] lg:auto-cols-[calc((100%-64px)/5)] xl:auto-cols-[calc((100%-80px)/6)] 2xl:auto-cols-[calc((100%-96px)/7)]"
      >
        {listings.map((listing) => (
          <div key={listing.id} className="snap-start">
            <ListingCard
              listing={listing}
              stay={stay}
              variant="row"
              sizes="(min-width: 1280px) 15vw, 45vw"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
