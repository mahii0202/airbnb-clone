"use client";

import { RangeCalendar } from "@/components/search/range-calendar";
import { formatShort, fromISODate, nightsBetween, toISODate } from "@/lib/dates";

import { bookedMatchers } from "./booked-days";
import { useStay } from "./use-stay";

/** The "N nights in City" calendar section of the listing page. */
export function StayCalendar({
  city,
  booked,
}: {
  city: string;
  booked: { check_in: string; check_out: string }[];
}) {
  const { stay, setStay } = useStay();
  const nights = stay.check_in && stay.check_out ? nightsBetween(stay.check_in, stay.check_out) : 0;
  const from = fromISODate(stay.check_in);
  const to = fromISODate(stay.check_out);

  return (
    <section className="border-b border-line py-12">
      <h2 className="text-[22px] font-semibold">
        {nights ? `${nights} night${nights > 1 ? "s" : ""} in ${city}` : "Select check-in date"}
      </h2>
      <p className="mt-1 mb-6 text-sm text-grey">
        {nights
          ? `${formatShort(stay.check_in!)} – ${formatShort(stay.check_out!)}`
          : "Add your travel dates for exact pricing"}
      </p>
      <RangeCalendar
        value={from ? { from, to } : undefined}
        disabled={bookedMatchers(booked)}
        onChange={(range) =>
          setStay({
            check_in: range?.from ? toISODate(range.from) : undefined,
            check_out:
              range?.to && range.from && range.to > range.from ? toISODate(range.to) : undefined,
          })
        }
      />
      {from ? (
        <button
          onClick={() => setStay({ check_in: undefined, check_out: undefined })}
          className="mt-4 text-sm font-semibold underline"
        >
          Clear dates
        </button>
      ) : null}
    </section>
  );
}
