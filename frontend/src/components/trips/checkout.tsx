"use client";

import { ArrowLeft, CreditCard, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/modal";
import { useApp } from "@/components/providers";
import { bookedMatchers } from "@/components/rooms/booked-days";
import { useQuote, useStay } from "@/components/rooms/use-stay";
import { GuestStepper } from "@/components/search/guest-stepper";
import { RangeCalendar } from "@/components/search/range-calendar";
import { api, type Schemas } from "@/lib/api/client";
import { formatRange, formatShort, fromISODate, toISODate } from "@/lib/dates";
import { formatRating, placeHeading } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { guestLabel, stayQuery } from "@/lib/search";

type Listing = Schemas["ListingDetail"];
type ErrorBody = { error?: { code?: string; message?: string } };

export function Checkout({
  listing,
  booked,
}: {
  listing: Listing;
  booked: { check_in: string; check_out: string }[];
}) {
  const router = useRouter();
  const { currency } = useApp();
  const { stay, setStay, adults } = useStay();
  const { quote, error: quoteError } = useQuote(listing.id, stay);
  const [editing, setEditing] = useState<"dates" | "guests" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(booked);

  // One Idempotency-Key per distinct request: a double click or a retry after a network error
  // reuses the key, so the server returns the first booking instead of creating a second one.
  const keys = useRef(new Map<string, string>());

  const body = {
    listing_id: listing.id,
    check_in: stay.check_in ?? "",
    check_out: stay.check_out ?? "",
    adults,
    children: stay.children,
    infants: stay.infants,
    pets: stay.pets,
  };
  const guests = { adults, children: stay.children, infants: stay.infants, pets: stay.pets };
  const ready = Boolean(stay.check_in && stay.check_out && quote);

  async function confirm() {
    if (!ready || submitting) return;
    const signature = JSON.stringify(body);
    if (!keys.current.has(signature)) keys.current.set(signature, crypto.randomUUID());

    setSubmitting(true);
    setError(null);
    const {
      data,
      error: err,
      response,
    } = await api.POST("/api/v1/bookings", {
      body,
      headers: { "Idempotency-Key": keys.current.get(signature)! },
    });
    if (data) {
      toast("Your booking is confirmed");
      router.push(`/trips/${data.id}?new=1`);
      return;
    }
    setSubmitting(false);
    const code = (err as ErrorBody | undefined)?.error?.code;
    if (response.status === 409 && code === "BOOKING_CONFLICT") {
      // Someone else just took these dates: show it and let the guest pick again.
      setError("Those dates were just booked by someone else. Please choose different dates.");
      const { data: availability } = await api.GET("/api/v1/listings/{listing_id}/availability", {
        params: { path: { listing_id: listing.id } },
      });
      if (availability) setBlocked(availability.booked);
      setEditing("dates");
    } else {
      setError(
        (err as ErrorBody | undefined)?.error?.message ?? "Booking failed. Please try again.",
      );
    }
  }

  const changeButton = "rounded-lg border border-ink px-4 py-2 text-sm font-semibold hover:bg-wash";

  return (
    <div className="grid gap-12 md:grid-cols-[1fr_minmax(0,_460px)] lg:gap-24">
      <div>
        <div className="mb-8 flex items-center gap-4 md:-ml-16">
          <Link
            href={`/rooms/${listing.id}?${stayQuery({ ...stay, adults })}`}
            aria-label="Back to the listing"
            className="flex size-12 items-center justify-center rounded-full hover:bg-wash"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-[32px] leading-9 font-semibold">Confirm and pay</h1>
        </div>

        <section className="rounded-2xl border border-line p-6">
          <h2 className="mb-1 text-[22px] font-semibold">Pay with</h2>
          <p className="mb-5 text-sm text-grey">
            Payments are coming soon. Your booking is confirmed without charging a card.
          </p>
          <div className="space-y-0 overflow-hidden rounded-lg border border-[#b0b0b0] opacity-60">
            <div className="flex items-center gap-3 border-b border-[#b0b0b0] px-4 py-3.5">
              <CreditCard className="size-5" />
              <span className="text-base text-grey">Card number</span>
            </div>
            <div className="grid grid-cols-2">
              <span className="border-r border-[#b0b0b0] px-4 py-3.5 text-base text-grey">
                Expiry
              </span>
              <span className="px-4 py-3.5 text-base text-grey">CVV</span>
            </div>
          </div>
        </section>

        <section className="border-b border-line py-8">
          <h2 className="mb-3 text-[22px] font-semibold">Cancellation policy</h2>
          <p className="text-base">
            {stay.check_in ? (
              <>
                <span className="font-semibold">
                  Free cancellation before {formatShort(stay.check_in)}.
                </span>{" "}
              </>
            ) : (
              "Free cancellation until the day before check-in. "
            )}
            Cancel from your trip page and you get a full refund. Once the stay has started, it
            can&apos;t be cancelled.
          </p>
        </section>

        <section className="border-b border-line py-8">
          <h2 className="mb-3 text-[22px] font-semibold">Ground rules</h2>
          <p className="mb-3 text-base">
            We ask every guest to remember a few simple things about what makes a great guest.
          </p>
          <ul className="list-disc space-y-1 pl-6 text-base">
            <li>Follow the house rules</li>
            <li>Treat your host&apos;s home like your own</li>
          </ul>
        </section>

        <p className="mt-8 text-xs text-grey">
          By selecting the button below, I agree to the house rules and ground rules.
        </p>
        {error || quoteError ? (
          <p role="alert" className="mt-4 rounded-lg bg-[#fff8f6] p-4 text-sm text-destructive">
            {error ?? quoteError}
          </p>
        ) : null}
        <button
          onClick={confirm}
          disabled={!ready || submitting}
          className="btn-brand mt-6 w-full rounded-lg py-4 text-base disabled:opacity-50 md:w-auto md:px-10"
        >
          {submitting ? "Confirming…" : "Confirm and pay"}
        </button>
      </div>

      <aside>
        <div className="sticky top-28 rounded-2xl border border-line p-6">
          <div className="flex gap-4 border-b border-line pb-6">
            <div className="relative size-[104px] shrink-0 overflow-hidden rounded-lg bg-wash">
              <Image
                src={listing.photos[0]?.url ?? "/seed/placeholder.svg"}
                alt=""
                fill
                sizes="104px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-base leading-5 font-semibold">{listing.title}</p>
              <p className="mt-1 text-sm text-grey">{placeHeading(listing)}</p>
              {listing.rating != null ? (
                <p className="mt-1 flex items-center gap-1 text-xs">
                  <Star className="size-3 fill-ink" /> {formatRating(listing.rating)} (
                  {listing.review_count}){listing.host.is_superhost ? " · Superhost" : ""}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-start justify-between border-b border-line py-5">
            <div>
              <p className="text-base font-semibold">Dates</p>
              <p className="text-base">
                {stay.check_in && stay.check_out
                  ? formatRange(stay.check_in, stay.check_out)
                  : "Add dates"}
              </p>
            </div>
            <button className={changeButton} onClick={() => setEditing("dates")}>
              Change
            </button>
          </div>
          <div className="flex items-start justify-between border-b border-line py-5">
            <div>
              <p className="text-base font-semibold">Guests</p>
              <p className="text-base">{guestLabel(guests)}</p>
            </div>
            <button className={changeButton} onClick={() => setEditing("guests")}>
              Change
            </button>
          </div>

          {quote ? (
            <>
              <div className="space-y-3 border-b border-line py-5 text-base">
                <p className="font-semibold">Price details</p>
                <div className="flex justify-between">
                  <span>
                    {quote.nights} night{quote.nights > 1 ? "s" : ""} x{" "}
                    {formatMoney(quote.nightly_price, currency)}
                  </span>
                  <span>{formatMoney(quote.nightly_subtotal, currency)}</span>
                </div>
                {quote.cleaning_fee ? (
                  <div className="flex justify-between">
                    <span>Cleaning fee</span>
                    <span>{formatMoney(quote.cleaning_fee, currency)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span>Service fee</span>
                  <span>{formatMoney(quote.service_fee, currency)}</span>
                </div>
                {quote.taxes.map((tax) => (
                  <div key={tax.name} className="flex justify-between">
                    <span>{tax.name}</span>
                    <span>{formatMoney(tax.amount, currency)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-5 text-base font-semibold">
                <span>
                  Total <span className="underline">INR</span>
                </span>
                <span>{formatMoney(quote.total)}</span>
              </div>
              {currency.code !== "INR" ? (
                <p className="mt-1 text-right text-sm text-grey">
                  about {formatMoney(quote.total, currency)}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </aside>

      <Modal
        open={editing === "dates"}
        onOpenChange={(o) => !o && setEditing(null)}
        title="Change dates"
        className="max-w-[760px]"
      >
        <RangeCalendar
          value={
            stay.check_in
              ? { from: fromISODate(stay.check_in), to: fromISODate(stay.check_out) }
              : undefined
          }
          disabled={bookedMatchers(blocked)}
          onChange={(range) => {
            const done = range?.from && range.to && range.to > range.from;
            setError(null);
            setStay({
              check_in: range?.from ? toISODate(range.from) : undefined,
              check_out: done ? toISODate(range.to!) : undefined,
            });
            if (done) setEditing(null);
          }}
        />
      </Modal>
      <Modal
        open={editing === "guests"}
        onOpenChange={(o) => !o && setEditing(null)}
        title="Change guests"
      >
        <GuestStepper
          value={guests}
          maxGuests={listing.max_guests}
          onChange={(next) => setStay(next)}
        />
        <p className="mt-4 text-sm text-grey">
          This place has a maximum of {listing.max_guests} guests, not including infants.
          {listing.pets_allowed ? "" : " Pets aren't allowed."}
        </p>
      </Modal>
    </div>
  );
}
