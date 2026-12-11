"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useApp } from "@/components/providers";
import { GuestStepper } from "@/components/search/guest-stepper";
import { RangeCalendar } from "@/components/search/range-calendar";
import { formatShort, fromISODate, toISODate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { guestLabel, stayQuery } from "@/lib/search";
import { cn } from "@/lib/utils";

import { bookedMatchers } from "./booked-days";
import { useQuote, useStay } from "./use-stay";

type Props = {
  listingId: number;
  pricePerNight: number;
  maxGuests: number;
  booked: { check_in: string; check_out: string }[];
};

/** Closes a popover when the visitor clicks outside it. */
function useOutsideClose(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, close]);
  return ref;
}

/** Sticky price card: dates, guests, live price breakdown and Reserve. */
export function BookingCard({ listingId, pricePerNight, maxGuests, booked }: Props) {
  const { currency } = useApp();
  const { stay, setStay, adults } = useStay();
  const { quote, error } = useQuote(listingId, stay);
  const [panel, setPanel] = useState<"dates" | "guests" | null>(null);
  const datesRef = useOutsideClose(panel === "dates", () => setPanel(null));
  const guestsRef = useOutsideClose(panel === "guests", () => setPanel(null));

  const hasDates = Boolean(stay.check_in && stay.check_out);
  const guests = { adults, children: stay.children, infants: stay.infants, pets: stay.pets };
  const reserveHref = `/book/${listingId}?${stayQuery({ ...stay, adults })}`;
  const box = "flex flex-col px-3 py-2.5 text-left";
  const boxLabel = "text-[10px] font-extrabold tracking-wide uppercase";

  return (
    <div className="rounded-xl border border-line p-6 shadow-card">
      <p className="mb-6 text-[22px] font-semibold">
        {quote ? (
          <>
            <span className="underline">{formatMoney(quote.total, currency)}</span>{" "}
            <span className="text-base font-normal">
              for {quote.nights} night{quote.nights > 1 ? "s" : ""}
            </span>
          </>
        ) : (
          <>
            {formatMoney(pricePerNight, currency)}{" "}
            <span className="text-base font-normal">night</span>
          </>
        )}
      </p>

      <div className="relative rounded-lg border border-[#b0b0b0]">
        <div ref={datesRef}>
          <button
            type="button"
            onClick={() => setPanel(panel === "dates" ? null : "dates")}
            className="grid w-full grid-cols-2 border-b border-[#b0b0b0]"
          >
            <span className={box}>
              <span className={boxLabel}>Check-in</span>
              <span className={cn("text-sm", !stay.check_in && "text-grey")}>
                {stay.check_in ? formatShort(stay.check_in) : "Add date"}
              </span>
            </span>
            <span className={cn(box, "border-l border-[#b0b0b0]")}>
              <span className={boxLabel}>Checkout</span>
              <span className={cn("text-sm", !stay.check_out && "text-grey")}>
                {stay.check_out ? formatShort(stay.check_out) : "Add date"}
              </span>
            </span>
          </button>
          {panel === "dates" ? (
            <div className="absolute top-0 right-0 z-30 rounded-xl bg-white p-6 shadow-[0_6px_20px_rgb(0_0_0/0.2)]">
              <RangeCalendar
                value={
                  stay.check_in
                    ? { from: fromISODate(stay.check_in), to: fromISODate(stay.check_out) }
                    : undefined
                }
                disabled={bookedMatchers(booked)}
                onChange={(range) => {
                  const done = range?.from && range.to && range.to > range.from;
                  setStay({
                    check_in: range?.from ? toISODate(range.from) : undefined,
                    check_out: done ? toISODate(range.to!) : undefined,
                  });
                  if (done) setPanel(null);
                }}
              />
              <div className="mt-4 flex justify-end gap-4">
                <button
                  onClick={() => setStay({ check_in: undefined, check_out: undefined })}
                  className="text-sm font-semibold underline"
                >
                  Clear dates
                </button>
                <button
                  onClick={() => setPanel(null)}
                  className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div ref={guestsRef}>
          <button
            type="button"
            onClick={() => setPanel(panel === "guests" ? null : "guests")}
            className={cn(box, "w-full flex-row items-center justify-between")}
          >
            <span className="flex flex-col">
              <span className={boxLabel}>Guests</span>
              <span className="text-sm">{guestLabel(guests)}</span>
            </span>
            {panel === "guests" ? (
              <ChevronUp className="size-5" />
            ) : (
              <ChevronDown className="size-5" />
            )}
          </button>
          {panel === "guests" ? (
            <div className="absolute inset-x-0 top-full z-30 mt-1 rounded-lg bg-white p-4 shadow-[0_6px_20px_rgb(0_0_0/0.2)]">
              <GuestStepper
                value={guests}
                maxGuests={maxGuests}
                onChange={(next) => setStay(next)}
              />
              <p className="mt-4 text-xs text-grey">
                This place has a maximum of {maxGuests} guests, not including infants.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {hasDates && !error ? (
        <Link
          href={reserveHref}
          className="btn-brand mt-4 block w-full rounded-lg py-3.5 text-center text-base"
        >
          Reserve
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setPanel("dates")}
          className="btn-brand mt-4 w-full rounded-lg py-3.5 text-base"
        >
          Check availability
        </button>
      )}

      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {quote ? (
        <>
          <p className="mt-3 text-center text-sm">You won&apos;t be charged yet</p>
          <dl className="mt-6 space-y-3 text-base">
            <div className="flex justify-between">
              <dt className="underline">
                {formatMoney(quote.nightly_price, currency)} x {quote.nights} night
                {quote.nights > 1 ? "s" : ""}
              </dt>
              <dd>{formatMoney(quote.nightly_subtotal, currency)}</dd>
            </div>
            {quote.cleaning_fee ? (
              <div className="flex justify-between">
                <dt className="underline">Cleaning fee</dt>
                <dd>{formatMoney(quote.cleaning_fee, currency)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="underline">Service fee</dt>
              <dd>{formatMoney(quote.service_fee, currency)}</dd>
            </div>
            {quote.taxes.map((tax) => (
              <div key={tax.name} className="flex justify-between">
                <dt className="underline">{tax.name}</dt>
                <dd>{formatMoney(tax.amount, currency)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex justify-between border-t border-line pt-6 text-base font-semibold">
            <span>Total{currency.code !== "INR" ? " (approx.)" : ""}</span>
            <span>{formatMoney(quote.total, currency)}</span>
          </div>
          {currency.code !== "INR" ? (
            <p className="mt-2 text-xs text-grey">
              You&apos;ll be charged {formatMoney(quote.total)} in Indian rupees.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** Mobile: the booking card becomes a bar fixed to the bottom of the screen. */
export function MobileBookingBar({
  listingId,
  pricePerNight,
}: {
  listingId: number;
  pricePerNight: number;
}) {
  const { currency } = useApp();
  const { stay, adults } = useStay();
  const { quote } = useQuote(listingId, stay);
  const hasDates = Boolean(stay.check_in && stay.check_out);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-line bg-white px-6 py-4 md:hidden">
      <div>
        <p className="text-base font-semibold">
          {quote ? formatMoney(quote.total, currency) : formatMoney(pricePerNight, currency)}
          <span className="font-normal"> {quote ? `for ${quote.nights} nights` : "night"}</span>
        </p>
        {hasDates ? (
          <p className="text-sm underline">
            {formatShort(stay.check_in!)} – {formatShort(stay.check_out!)}
          </p>
        ) : null}
      </div>
      {hasDates ? (
        <Link
          href={`/book/${listingId}?${stayQuery({ ...stay, adults })}`}
          className="btn-brand rounded-lg px-6 py-3 text-base"
        >
          Reserve
        </Link>
      ) : (
        <a href="#availability" className="btn-brand rounded-lg px-6 py-3 text-base">
          Check availability
        </a>
      )}
    </div>
  );
}
