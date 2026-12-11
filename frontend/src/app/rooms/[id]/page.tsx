import { CalendarCheck, Medal, PawPrint, Waves, Laptop, KeyRound } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Header } from "@/components/layout/header";
import { AmenityIcon } from "@/components/rooms/amenity-icon";
import { BookingCard, MobileBookingBar } from "@/components/rooms/booking-card";
import { MapSection } from "@/components/rooms/map-section";
import { PhotoGallery } from "@/components/rooms/photo-gallery";
import { Reviews } from "@/components/rooms/reviews";
import { RoomActions } from "@/components/rooms/room-actions";
import { ShowMore } from "@/components/rooms/show-more";
import { StayCalendar } from "@/components/rooms/stay-calendar";
import { serverApi } from "@/lib/api/server";
import type { Schemas } from "@/lib/api/client";
import { formatRating, placeSubtitle, plural } from "@/lib/labels";

type Listing = Schemas["ListingDetail"];
type Params = { params: Promise<{ id: string }> };

async function getListing(id: string) {
  if (!/^\d+$/.test(id)) return null;
  const api = await serverApi();
  const { data } = await api.GET("/api/v1/listings/{listing_id}", {
    params: { path: { listing_id: Number(id) } },
  });
  return data ?? null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const listing = await getListing((await params).id);
  return { title: listing ? listing.title : "Listing not found" };
}

function yearsHosting(joined: string) {
  const years = Math.floor((Date.now() - new Date(joined).getTime()) / (365.25 * 86_400_000));
  return years >= 1 ? `${plural(years, "year")} hosting` : "New host";
}

/** Two or three short highlights worked out from the listing's own data. */
function highlights(l: Listing) {
  const codes = new Set(l.amenities.map((a) => a.code));
  const items: { icon: typeof Medal; title: string; text: string }[] = [];
  if (l.host.is_superhost)
    items.push({
      icon: Medal,
      title: `${l.host.name.split(" ")[0]} is a Superhost`,
      text: "Superhosts are experienced, highly rated hosts.",
    });
  if (codes.has("workspace"))
    items.push({
      icon: Laptop,
      title: "Dedicated workspace",
      text: "A common area with wifi that's well suited for working.",
    });
  if (codes.has("pool"))
    items.push({
      icon: Waves,
      title: "Dive right in",
      text: "This is one of the few places in the area with a pool.",
    });
  if (l.pets_allowed)
    items.push({
      icon: PawPrint,
      title: "Furry friends welcome",
      text: "Bring your pets along for the stay.",
    });
  items.push({
    icon: KeyRound,
    title: "Self check-in",
    text: "Check yourself in with the lockbox.",
  });
  items.push({
    icon: CalendarCheck,
    title: "Book with confidence",
    text: "Booked dates are blocked straight away, so no one else can take them.",
  });
  return items.slice(0, 3);
}

export default async function RoomPage({ params }: Params) {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();

  const api = await serverApi();
  const [{ data: reviews }, { data: availability }] = await Promise.all([
    api.GET("/api/v1/listings/{listing_id}/reviews", {
      params: { path: { listing_id: listing.id }, query: { page_size: 6 } },
    }),
    api.GET("/api/v1/listings/{listing_id}/availability", {
      params: { path: { listing_id: listing.id } },
    }),
  ]);
  const booked = availability?.booked ?? [];
  const host = listing.host;
  const amenityGroups = [...new Set(listing.amenities.map((a) => a.group))];
  const facts = [
    plural(listing.max_guests, "guest"),
    plural(listing.bedrooms, "bedroom"),
    plural(listing.beds, "bed"),
    plural(listing.bathrooms, "bathroom"),
  ].filter((x) => !x.startsWith("0 "));

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 pt-6 pb-28 md:px-10 md:pb-16 xl:px-0">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h1 className="text-[26px] leading-[30px] font-semibold">{listing.title}</h1>
          <RoomActions listingId={listing.id} />
        </div>

        <PhotoGallery photos={listing.photos} title={listing.title} />

        <div className="mt-8 grid gap-16 md:grid-cols-[1fr_minmax(0,_372px)] lg:gap-24">
          <div>
            <section className="border-b border-line pb-8">
              <h2 className="text-[22px] font-semibold">{placeSubtitle(listing)}</h2>
              <p className="mt-1 text-base">{facts.join(" · ")}</p>
              <p className="mt-1 text-base font-semibold">
                {listing.rating !== null && listing.rating !== undefined ? (
                  <>
                    ★ {formatRating(listing.rating)} ·{" "}
                    <a href="#reviews" className="underline">
                      {plural(listing.review_count, "review")}
                    </a>
                  </>
                ) : (
                  "★ New"
                )}
              </p>
              {listing.is_guest_favourite ? (
                <p className="mt-6 rounded-xl border border-line px-6 py-4 text-base font-semibold">
                  Guest favourite · One of the most loved homes on this site, according to guests
                </p>
              ) : null}
            </section>

            <section className="flex items-center gap-6 border-b border-line py-6">
              <span className="flex size-10 items-center justify-center rounded-full bg-ink text-base font-semibold text-white">
                {host.name.charAt(0)}
              </span>
              <div>
                <p className="text-base font-semibold">Hosted by {host.name}</p>
                <p className="text-sm text-grey">
                  {host.is_superhost ? "Superhost · " : ""}
                  {yearsHosting(host.joined_at)}
                </p>
              </div>
            </section>

            <section className="space-y-6 border-b border-line py-8">
              {highlights(listing).map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex gap-6">
                  <Icon className="mt-1 size-6 shrink-0" strokeWidth={1.5} />
                  <div>
                    <p className="text-base font-semibold">{title}</p>
                    <p className="text-sm text-grey">{text}</p>
                  </div>
                </div>
              ))}
            </section>

            <section className="border-b border-line py-8">
              <p className="line-clamp-6 text-base leading-6 whitespace-pre-line">
                {listing.description}
              </p>
              <div className="mt-4">
                <ShowMore label="Show more" title="About this place">
                  <p className="text-base leading-6 whitespace-pre-line">{listing.description}</p>
                </ShowMore>
              </div>
            </section>

            <section className="border-b border-line py-12">
              <h2 className="mb-6 text-[22px] font-semibold">What this place offers</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {listing.amenities.slice(0, 10).map((a) => (
                  <li key={a.code} className="flex items-center gap-4 text-base">
                    <AmenityIcon name={a.icon} />
                    {a.name}
                  </li>
                ))}
              </ul>
              {listing.amenities.length > 10 ? (
                <div className="mt-8">
                  <ShowMore
                    variant="button"
                    label={`Show all ${listing.amenities.length} amenities`}
                    title="What this place offers"
                  >
                    {amenityGroups.map((group) => (
                      <div key={group} className="mb-10 last:mb-0">
                        <h3 className="mb-4 text-lg font-semibold">{group}</h3>
                        <ul className="divide-y divide-line-soft">
                          {listing.amenities
                            .filter((a) => a.group === group)
                            .map((a) => (
                              <li key={a.code} className="flex items-center gap-4 py-5 text-base">
                                <AmenityIcon name={a.icon} />
                                {a.name}
                              </li>
                            ))}
                        </ul>
                      </div>
                    ))}
                  </ShowMore>
                </div>
              ) : null}
            </section>

            <div id="availability">
              <StayCalendar city={listing.city} booked={booked} />
            </div>
          </div>

          <aside className="hidden md:block">
            <div className="sticky top-28">
              <BookingCard
                listingId={listing.id}
                pricePerNight={listing.price_per_night}
                maxGuests={listing.max_guests}
                booked={booked}
              />
            </div>
          </aside>
        </div>

        <Reviews
          listingId={listing.id}
          rating={listing.rating ?? null}
          total={listing.review_count}
          first={reviews?.items ?? []}
        />

        <section className="border-b border-line py-12">
          <h2 className="mb-6 text-[22px] font-semibold">Where you&apos;ll be</h2>
          <MapSection lat={listing.lat} lng={listing.lng} />
          <p className="mt-6 text-base font-semibold">
            {listing.city}, {listing.region}, {listing.country}
          </p>
          <p className="mt-1 text-sm text-grey">The exact location is shared after booking.</p>
        </section>

        <section className="border-b border-line py-12">
          <h2 className="mb-6 text-[22px] font-semibold">Meet your host</h2>
          <div className="grid items-center gap-10 md:grid-cols-[380px_1fr]">
            <div className="grid grid-cols-[1fr_auto] items-center gap-6 rounded-3xl p-8 shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
              <div className="text-center">
                <span className="mx-auto flex size-24 items-center justify-center rounded-full bg-ink text-4xl font-semibold text-white">
                  {host.name.charAt(0)}
                </span>
                <p className="mt-3 text-[28px] leading-8 font-bold">{host.name.split(" ")[0]}</p>
                {host.is_superhost ? <p className="text-sm font-semibold">Superhost</p> : null}
              </div>
              <dl className="divide-y divide-line text-sm">
                <div className="pb-3">
                  <dt className="text-[22px] font-bold">{host.review_count}</dt>
                  <dd className="text-xs">Reviews</dd>
                </div>
                <div className="py-3">
                  <dt className="text-[22px] font-bold">
                    {host.rating !== null ? `${formatRating(host.rating)}★` : "New"}
                  </dt>
                  <dd className="text-xs">Rating</dd>
                </div>
                <div className="pt-3">
                  <dt className="text-[22px] font-bold">{host.listing_count}</dt>
                  <dd className="text-xs">Listings</dd>
                </div>
              </dl>
            </div>
            <div className="text-base">
              <p className="font-semibold">Host details</p>
              <p className="mt-2">Response rate: 100%</p>
              <p>Responds within an hour</p>
              <p className="mt-6 text-xs text-grey">
                Messaging hosts is coming soon. To protect your payment, always book and pay through
                this site.
              </p>
            </div>
          </div>
        </section>

        <section className="py-12">
          <h2 className="mb-6 text-[22px] font-semibold">Things to know</h2>
          <div className="grid gap-8 text-base md:grid-cols-3">
            <div>
              <h3 className="mb-3 font-semibold">House rules</h3>
              <p>Check-in after 2:00 pm</p>
              <p>Checkout before 11:00 am</p>
              <p>{listing.max_guests} guests maximum</p>
              <p>{listing.pets_allowed ? "Pets allowed" : "No pets"}</p>
            </div>
            <div>
              <h3 className="mb-3 font-semibold">Safety &amp; property</h3>
              {listing.amenities.some((a) => a.code === "smoke_alarm") ? (
                <p>Smoke alarm</p>
              ) : (
                <p>No smoke alarm listed</p>
              )}
              {listing.amenities.some((a) => a.code === "co_alarm") ? (
                <p>Carbon monoxide alarm</p>
              ) : (
                <p>No carbon monoxide alarm listed</p>
              )}
            </div>
            <div>
              <h3 className="mb-3 font-semibold">Cancellation policy</h3>
              <p>Free cancellation until the day before check-in.</p>
              <p>After that, the reservation can&apos;t be cancelled.</p>
            </div>
          </div>
        </section>
      </main>
      <MobileBookingBar listingId={listing.id} pricePerNight={listing.price_per_night} />
    </>
  );
}
