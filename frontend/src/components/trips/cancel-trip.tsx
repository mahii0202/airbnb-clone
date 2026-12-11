"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/modal";
import { api, errorMessage } from "@/lib/api/client";

/** "Cancel reservation" with a confirmation step. Shown only for upcoming confirmed stays. */
export function CancelTrip({ bookingId, city }: { bookingId: number; city: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    const { error } = await api.POST("/api/v1/bookings/{booking_id}/cancel", {
      params: { path: { booking_id: bookingId } },
    });
    setBusy(false);
    if (error) {
      toast(errorMessage(error));
      return;
    }
    setOpen(false);
    toast("Your reservation is cancelled");
    router.refresh();
  }

  return (
    <div className="py-5">
      <p className="text-base font-semibold">Change of plans?</p>
      <p className="mb-4 text-sm text-grey">
        You can cancel for free until check-in. Your dates open up for other guests right away.
      </p>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-ink px-6 py-3 text-base font-semibold hover:bg-wash"
      >
        Cancel reservation
      </button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Cancel reservation"
        footer={
          <div className="flex items-center justify-between">
            <button
              onClick={() => setOpen(false)}
              className="text-base font-semibold underline"
              disabled={busy}
            >
              Keep reservation
            </button>
            <button
              onClick={cancel}
              disabled={busy}
              className="rounded-lg bg-ink px-6 py-3 text-base font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Cancelling…" : "Cancel reservation"}
            </button>
          </div>
        }
      >
        <p className="text-base">
          Are you sure you want to cancel your stay in {city}? This can&apos;t be undone, and the
          dates may be booked by someone else.
        </p>
        <p className="mt-3 text-sm text-grey">
          No payment was taken, so there is nothing to refund.
        </p>
      </Modal>
    </div>
  );
}
