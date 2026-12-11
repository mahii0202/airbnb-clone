"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import type { Schemas } from "@/lib/api/client";
import { formatRange } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Booking = Schemas["BookingOut"];

const TripsMap = dynamic(() => import("./trips-map"), {
  ssr: false,
  loading: () => <div className="h-full min-h-[480px] animate-pulse rounded-2xl bg-wash" />,
});

function TripRow({ booking, past }: { booking: Booking; past: boolean }) {
  const l = booking.listing;
  return (
    <Link
      href={`/trips/${booking.id}`}
      className="flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-wash"
    >
      <div className="relative size-[104px] shrink-0 overflow-hidden rounded-xl bg-wash">
        <Image
          src={l.photo_url ?? "/seed/placeholder.svg"}
          alt=""
          fill
          sizes="104px"
          className="object-cover"
        />
      </div>
      <div className="min-w-0">
        <p className="text-lg leading-6 font-semibold">{l.city}</p>
        <p className="text-sm text-grey">
          {formatRange(booking.check_in, booking.check_out)} {booking.check_in.slice(0, 4)}
        </p>
        <p className="truncate text-sm text-grey">
          {l.title} · Hosted by {l.host_name}
        </p>
        {booking.status === "cancelled" ? (
          <p className="text-sm font-semibold text-destructive">Cancelled</p>
        ) : past ? (
          <p className="text-sm font-semibold">
            {booking.review_rating ? `★ ${booking.review_rating} · Reviewed` : "Write a review"}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

export function TripsView({ trips }: { trips: Schemas["TripsOut"] }) {
  const tabs = [
    { key: "upcoming", label: "Upcoming", items: trips.upcoming },
    { key: "past", label: "Past", items: trips.past },
    ...(trips.cancelled.length
      ? [{ key: "cancelled", label: "Cancelled", items: trips.cancelled }]
      : []),
  ];
  const [tab, setTab] = useState(trips.upcoming.length || !trips.past.length ? "upcoming" : "past");
  const items = tabs.find((t) => t.key === tab)?.items ?? [];
  const pins = items.map((b) => ({
    id: b.id,
    lat: b.listing.lat,
    lng: b.listing.lng,
    label: b.listing.city,
  }));

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,_520px)_1fr]">
      <div>
        <h1 className="mb-6 text-[32px] leading-9 font-semibold">Trips</h1>
        <div role="tablist" className="mb-6 flex gap-6 border-b border-line-soft">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "-mb-px border-b-2 pb-3 text-base font-semibold",
                tab === t.key ? "border-ink" : "border-transparent text-grey hover:text-ink",
              )}
            >
              {t.label} ({t.items.length})
            </button>
          ))}
        </div>
        {items.length ? (
          <div className="space-y-2">
            {items.map((b) => (
              <TripRow key={b.id} booking={b} past={tab === "past"} />
            ))}
          </div>
        ) : (
          <div className="border-b border-line pb-10">
            <p className="text-[22px] font-semibold">
              {tab === "upcoming" ? "No trips booked… yet!" : "No past trips"}
            </p>
            <p className="mt-2 mb-6 text-base text-grey">
              Time to dust off your bags and start planning your next adventure.
            </p>
            <Link
              href="/"
              className="rounded-lg border border-ink px-6 py-3 text-base font-semibold hover:bg-wash"
            >
              Start searching
            </Link>
          </div>
        )}
      </div>
      <div className="hidden lg:block">
        {pins.length ? <TripsMap key={tab} pins={pins} /> : null}
      </div>
    </div>
  );
}
