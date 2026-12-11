"use client";

import Link from "next/link";

import { ListingCard } from "@/components/listing/listing-card";
import { useApp } from "@/components/providers";
import type { Schemas } from "@/lib/api/client";

/** Saved homes. Un-hearting a card removes it from the page straight away. */
export function WishlistGrid({ listings }: { listings: Schemas["ListingCard"][] }) {
  const { savedIds, savedLoaded } = useApp();
  // Until the provider has loaded the saved ids, trust the server's list.
  const shown = savedLoaded ? listings.filter((l) => savedIds.has(l.id)) : listings;

  if (shown.length === 0) {
    return (
      <div className="max-w-md">
        <p className="text-[22px] font-semibold">Create your first wishlist</p>
        <p className="mt-2 mb-6 text-base text-grey">
          As you search, tap the heart icon to save your favourite places to stay.
        </p>
        <Link
          href="/"
          className="rounded-lg border border-ink px-6 py-3 text-base font-semibold hover:bg-wash"
        >
          Start searching
        </Link>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {shown.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}
