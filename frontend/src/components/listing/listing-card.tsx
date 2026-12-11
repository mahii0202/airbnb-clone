"use client";

import Link from "next/link";

import { useApp } from "@/components/providers";
import type { Schemas } from "@/lib/api/client";
import { formatRange } from "@/lib/dates";
import { formatRating, placeHeading, roomsLine } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import { HeartButton } from "./heart-button";
import { PhotoCarousel } from "./photo-carousel";

type Card = Schemas["ListingCard"];

type Props = {
  listing: Card;
  /** Query string with dates and guests, carried over to the listing page. */
  stay?: string;
  checkIn?: string;
  checkOut?: string;
  /** "row": compact card for home page rows. "grid": fuller search result card. */
  variant?: "row" | "grid";
  sizes?: string;
};

/** "Guest favourite" (white pill) wins over "Superhost" (dark pill), as on Airbnb's cards. */
function Badge({ listing }: { listing: Card }) {
  const favourite = listing.is_guest_favourite;
  if (!favourite && !listing.is_superhost) return null;
  return (
    <span
      className={cn(
        "absolute top-3 left-3 max-w-[calc(100%-3.25rem)] truncate rounded-full px-3 py-1 text-[13px] font-semibold shadow-sm",
        favourite ? "bg-white/95 text-ink" : "bg-ink/85 text-white",
      )}
    >
      {favourite ? "Guest favourite" : "Superhost"}
    </span>
  );
}

export function ListingCard({ listing, stay, checkIn, checkOut, variant = "grid", sizes }: Props) {
  const { currency } = useApp();
  const href = `/rooms/${listing.id}${stay ? `?${stay}` : ""}`;
  const rating =
    listing.rating !== null && listing.rating !== undefined ? formatRating(listing.rating) : null;

  const price =
    listing.stay_total != null && listing.stay_nights ? (
      <>
        <span className={cn(variant === "grid" && "font-semibold text-ink underline")}>
          {formatMoney(listing.stay_total, currency)}
        </span>{" "}
        for {listing.stay_nights} night{listing.stay_nights > 1 ? "s" : ""}
      </>
    ) : (
      <>
        <span className={cn(variant === "grid" && "font-semibold text-ink")}>
          {formatMoney(listing.price_per_night, currency)}
        </span>{" "}
        night
      </>
    );

  return (
    <Link href={href} className="group block outline-offset-4">
      <div className="relative">
        <PhotoCarousel
          photos={listing.photos}
          sizes={sizes ?? "(min-width: 1280px) 20vw, (min-width: 744px) 33vw, 100vw"}
          className={cn(
            variant === "row" ? "aspect-[20/19] rounded-[20px]" : "aspect-[20/19] rounded-xl",
          )}
        />
        <Badge listing={listing} />
        <HeartButton listingId={listing.id} className="absolute top-3 right-3" />
      </div>

      {variant === "row" ? (
        <div className="mt-2 px-1 text-[13px] leading-[18px]">
          <h3 className="truncate text-[15px] leading-5 font-semibold text-ink">
            {placeHeading(listing)}
          </h3>
          <p className="truncate text-grey">
            {price}
            {rating ? <span className="whitespace-nowrap"> · ★ {rating}</span> : null}
          </p>
        </div>
      ) : (
        <div className="mt-3 text-[15px] leading-[19px]">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold text-ink">{placeHeading(listing)}</h3>
            <span className="shrink-0 text-ink">
              ★ {rating ? `${rating} (${listing.review_count})` : "New"}
            </span>
          </div>
          <p className="truncate text-grey">{listing.title}</p>
          <p className="truncate text-grey">{roomsLine(listing)}</p>
          {checkIn && checkOut ? (
            <p className="text-grey">{formatRange(checkIn, checkOut)}</p>
          ) : null}
          <p className="mt-1.5 text-grey">{price}</p>
        </div>
      )}
    </Link>
  );
}
