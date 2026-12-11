import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Header } from "@/components/layout/header";
import { LoginRequired } from "@/components/login-required";
import { CancelTrip } from "@/components/trips/cancel-trip";
import { PriceList } from "@/components/trips/price-list";
import { ReviewStay } from "@/components/trips/review-stay";
import { getCurrentUser, serverApi } from "@/lib/api/server";
import { fromISODate, todayUTC } from "@/lib/dates";
import { placeHeading } from "@/lib/labels";
import { guestLabel } from "@/lib/search";

export const metadata: Metadata = { title: "Your trip" };

const longDate = (value: string) =>
  fromISODate(value)!.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default async function TripPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ bookingId }, { new: isNew }] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(bookingId)) notFound();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 py-10 md:px-10 xl:px-0">
          <LoginRequired title="Your trip" text="Log in to see this booking." />
        </main>
      </>
    );
  }

  const { data: booking } = await (
    await serverApi()
  ).GET("/api/v1/bookings/{booking_id}", {
    params: { path: { booking_id: Number(bookingId) } },
  });
  if (!booking) notFound(); // missing, or not this user's booking
  const l = booking.listing;
  const today = todayUTC();
  const confirmed = booking.status === "confirmed";
  const stayIsOver = confirmed && booking.check_out <= today;
  const canCancel = confirmed && booking.check_in > today;

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 py-10 md:px-10 xl:px-0">
        {isNew ? (
          <div className="mb-8 flex items-center gap-3 rounded-2xl bg-[#f1f9f4] p-5 text-base">
            <CircleCheck className="size-6 text-[#008a05]" />
            <span>
              <strong>Your booking is confirmed.</strong> You&apos;re going to {l.city}!
            </span>
          </div>
        ) : null}
        {booking.status === "cancelled" ? (
          <div className="mb-8 rounded-2xl bg-wash p-5 text-base">
            <strong>This reservation was cancelled.</strong> The dates are open to other guests
            again.
          </div>
        ) : null}
        <Link href="/trips" className="text-sm font-semibold underline">
          ‹ All trips
        </Link>
        <h1 className="mt-4 mb-8 text-[32px] leading-9 font-semibold">Your stay in {l.city}</h1>

        <div className="grid gap-12 md:grid-cols-[1fr_minmax(0,_400px)]">
          <div>
            <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-wash">
              <Image
                src={l.photo_url ?? "/seed/placeholder.svg"}
                alt={l.title}
                fill
                sizes="(min-width: 744px) 60vw, 100vw"
                className="object-cover"
                priority
              />
            </div>
            <div className="grid grid-cols-2 border-b border-line py-6">
              <div>
                <p className="text-base font-semibold">Check-in</p>
                <p className="text-base">{longDate(booking.check_in)}</p>
                <p className="text-sm text-grey">After 2:00 pm</p>
              </div>
              <div className="border-l border-line pl-6">
                <p className="text-base font-semibold">Checkout</p>
                <p className="text-base">{longDate(booking.check_out)}</p>
                <p className="text-sm text-grey">Before 11:00 am</p>
              </div>
            </div>
            <dl className="divide-y divide-line text-base">
              <div className="py-5">
                <dt className="font-semibold">Where you&apos;re staying</dt>
                <dd>
                  {l.title} · {placeHeading(l)}
                </dd>
                <dd className="text-grey">
                  {l.street_address ? `${l.street_address}, ` : ""}
                  {l.city}, {l.region}
                  {l.postal_code ? ` ${l.postal_code}` : ""}, {l.country}
                </dd>
              </div>
              <div className="py-5">
                <dt className="font-semibold">Your host</dt>
                <dd>{l.host_name}</dd>
              </div>
              <div className="py-5">
                <dt className="font-semibold">Who&apos;s coming</dt>
                <dd>{guestLabel(booking)}</dd>
              </div>
              <div className="py-5">
                <dt className="font-semibold">Confirmation code</dt>
                <dd className="font-mono">#{String(booking.id).padStart(6, "0")}</dd>
              </div>
            </dl>
            {canCancel ? (
              <div className="border-t border-line">
                <CancelTrip bookingId={booking.id} city={l.city} />
              </div>
            ) : null}
            {stayIsOver ? (
              <div className="border-t border-line">
                <ReviewStay
                  bookingId={booking.id}
                  city={l.city}
                  rating={booking.review_rating ?? null}
                />
              </div>
            ) : null}
            {l.is_deleted ? (
              <p className="mt-4 text-sm text-grey">
                This listing has since been removed by the host.
              </p>
            ) : (
              <Link
                href={`/rooms/${l.id}`}
                className="mt-4 inline-block rounded-lg border border-ink px-6 py-3 text-base font-semibold hover:bg-wash"
              >
                View listing
              </Link>
            )}
          </div>

          <aside>
            <div className="rounded-2xl border border-line p-6">
              <h2 className="mb-4 text-[22px] font-semibold">Payment details</h2>
              <PriceList booking={booking} />
              <p className="mt-4 text-xs text-grey">
                Prices were fixed when you booked. Payments are coming soon, so no card was charged.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
