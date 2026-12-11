"use client";

import { useApp } from "@/components/providers";
import type { Schemas } from "@/lib/api/client";
import { formatMoney } from "@/lib/money";

/** The price breakdown frozen on a booking. Charged in INR; other currencies are shown too. */
export function PriceList({ booking }: { booking: Schemas["BookingOut"] }) {
  const { currency } = useApp();
  const rows = [
    [
      `${booking.nights} night${booking.nights > 1 ? "s" : ""} x ${formatMoney(booking.nightly_price)}`,
      booking.nightly_price * booking.nights,
    ],
    ...(booking.cleaning_fee ? [["Cleaning fee", booking.cleaning_fee] as const] : []),
    ["Service fee", booking.service_fee],
    ...booking.taxes.map((t) => [t.name, t.amount] as const),
  ] as const;

  return (
    <>
      <dl className="space-y-3 border-b border-line pb-5 text-base">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt>{label}</dt>
            <dd>{formatMoney(amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex justify-between pt-5 text-base font-semibold">
        <span>Total (INR)</span>
        <span>{formatMoney(booking.total)}</span>
      </div>
      {currency.code !== "INR" ? (
        <p className="mt-1 text-right text-sm text-grey">
          about {formatMoney(booking.total, currency)}
        </p>
      ) : null}
    </>
  );
}
