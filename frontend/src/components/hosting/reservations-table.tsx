"use client";

import Link from "next/link";

import type { Schemas } from "@/lib/api/client";
import { formatRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { guestLabel } from "@/lib/search";

type Booking = Schemas["BookingOut"];

export function ReservationsTable({ bookings, empty }: { bookings: Booking[]; empty: string }) {
  if (bookings.length === 0)
    return <p className="rounded-2xl bg-wash p-8 text-base text-grey">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line text-grey">
          <tr>
            <th className="py-3 font-semibold">Guest</th>
            <th className="py-3 font-semibold">Listing</th>
            <th className="py-3 font-semibold">Dates</th>
            <th className="py-3 font-semibold">Guests</th>
            <th className="py-3 font-semibold">Status</th>
            <th className="py-3 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {bookings.map((b) => (
            <tr key={b.id}>
              <td className="py-4 font-semibold">{b.guest.name}</td>
              <td className="max-w-64 truncate py-4">
                <Link href={`/rooms/${b.listing.id}`} className="hover:underline">
                  {b.listing.title}
                </Link>
              </td>
              <td className="py-4 whitespace-nowrap">
                {formatRange(b.check_in, b.check_out)} {b.check_in.slice(0, 4)}
              </td>
              <td className="py-4">{guestLabel(b)}</td>
              <td className="py-4 capitalize">{b.status}</td>
              <td className="py-4 text-right">{formatMoney(b.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
