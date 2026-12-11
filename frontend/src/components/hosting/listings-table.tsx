"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/modal";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { placeHeading } from "@/lib/labels";
import { formatMoney } from "@/lib/money";

type HostListing = Schemas["HostListingOut"];

export function ListingsTable({ listings }: { listings: HostListing[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<HostListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    const { error: err } = await api.DELETE("/api/v1/listings/{listing_id}", {
      params: { path: { listing_id: deleting.id } },
    });
    setBusy(false);
    if (err) {
      // 409 when guests still have upcoming stays: keep the dialog open and explain.
      setError(errorMessage(err));
      return;
    }
    toast("Listing deleted");
    setDeleting(null);
    router.refresh();
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-grey">
            <tr>
              <th className="py-3 font-semibold">Listing</th>
              <th className="py-3 font-semibold">Location</th>
              <th className="py-3 font-semibold">Status</th>
              <th className="py-3 font-semibold">Nightly price</th>
              <th className="py-3 font-semibold">Upcoming stays</th>
              <th className="py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {listings.map((l) => (
              <tr key={l.id}>
                <td className="py-3">
                  <Link href={`/rooms/${l.id}`} className="flex items-center gap-4 hover:underline">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-wash">
                      <Image
                        src={l.photos[0]?.url ?? "/seed/placeholder.svg"}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </span>
                    <span className="max-w-72 truncate font-semibold">{l.title}</span>
                  </Link>
                </td>
                <td className="py-3">
                  {l.city}, {l.country}
                  <span className="block text-grey">{placeHeading(l)}</span>
                </td>
                <td className="py-3">
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2 rounded-full bg-[#008a05]" /> Listed
                  </span>
                </td>
                <td className="py-3">{formatMoney(l.price_per_night)}</td>
                <td className="py-3">{l.upcoming_bookings}</td>
                <td className="py-3 text-right whitespace-nowrap">
                  <Link
                    href={`/hosting/listings/${l.id}/edit`}
                    className="rounded-lg px-3 py-2 font-semibold underline hover:bg-wash"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => {
                      setError(null);
                      setDeleting(l);
                    }}
                    className="rounded-lg px-3 py-2 font-semibold text-destructive underline hover:bg-wash"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete listing?"
        footer={
          <div className="flex items-center justify-between">
            <button onClick={() => setDeleting(null)} className="text-base font-semibold underline">
              Cancel
            </button>
            <button
              onClick={remove}
              disabled={busy || error !== null}
              className="rounded-lg bg-ink px-6 py-3 text-base font-semibold text-white disabled:opacity-40"
            >
              {busy ? "Deleting…" : "Delete"}
            </button>
          </div>
        }
      >
        <p className="text-base">
          <strong>{deleting?.title}</strong> will no longer appear in search. Past bookings stay in
          guests&apos; trips.
        </p>
        {error ? (
          <p role="alert" className="mt-4 rounded-lg bg-[#fff8f6] p-4 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </Modal>
    </>
  );
}
