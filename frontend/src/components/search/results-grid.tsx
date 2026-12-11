"use client";

import { List, Map as MapIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { ListingCard } from "@/components/listing/listing-card";
import type { Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";

// Leaflet needs the browser, so the map loads on the client only.
const ResultsMap = dynamic(() => import("./results-map"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-2xl bg-wash" />,
});

/** Search results beside a map of the same listings, like Airbnb's results page.
 * Hovering a card highlights its price tag; on phones a button switches between list and map. */
export function ResultsGrid({
  listings,
  stay,
  checkIn,
  checkOut,
}: {
  listings: Schemas["ListingCard"][];
  stay: string;
  checkIn?: string;
  checkOut?: string;
}) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,42%)] lg:gap-6">
      <div
        className={cn(
          "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3",
          showMap && "hidden lg:grid",
        )}
      >
        {listings.map((listing) => (
          <div
            key={listing.id}
            onMouseEnter={() => setActiveId(listing.id)}
            onMouseLeave={() => setActiveId(null)}
          >
            <ListingCard listing={listing} stay={stay} checkIn={checkIn} checkOut={checkOut} />
          </div>
        ))}
      </div>

      <div
        className={cn(
          "h-[calc(100dvh-180px)] lg:sticky lg:top-[104px] lg:block lg:h-[calc(100dvh-128px)]",
          showMap ? "block" : "hidden",
        )}
      >
        <ResultsMap listings={listings} stay={stay} activeId={activeId} />
      </div>

      <button
        type="button"
        onClick={() => {
          setShowMap((v) => !v);
          window.scrollTo(0, 0);
        }}
        className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 lg:hidden"
      >
        {showMap ? "Show list" : "Show map"}
        {showMap ? <List className="size-4" /> : <MapIcon className="size-4" />}
      </button>
    </div>
  );
}
