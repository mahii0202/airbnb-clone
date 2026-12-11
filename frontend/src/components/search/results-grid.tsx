"use client";

import { ListingCard } from "@/components/listing/listing-card";
import type { Schemas } from "@/lib/api/client";

/** Search results. A client component only because cards format prices in the chosen currency. */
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
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {listings.map((listing) => (
        <ListingCard
          key={listing.id}
          listing={listing}
          stay={stay}
          checkIn={checkIn}
          checkOut={checkOut}
        />
      ))}
    </div>
  );
}
