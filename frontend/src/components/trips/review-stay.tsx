"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/modal";
import { api, errorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const LABELS = ["", "Terrible", "Poor", "Okay", "Good", "Great"];
const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-4", n <= value ? "fill-ink text-ink" : "text-line")} />
      ))}
    </span>
  );
}

/** Shows the guest's rating once reviewed; otherwise a "Write a review" button and dialog. */
export function ReviewStay({
  bookingId,
  city,
  rating,
}: {
  bookingId: number;
  city: string;
  rating: number | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (rating) {
    return (
      <div className="py-5">
        <p className="text-base font-semibold">Your review</p>
        <Stars value={rating} className="mt-1" />
        <p className="text-sm text-grey">Thanks for sharing your stay with other guests.</p>
      </div>
    );
  }

  const ready = stars > 0 && comment.trim().length >= MIN_LENGTH;

  async function submit() {
    if (!ready || submitting) return;
    setSubmitting(true);
    const { error } = await api.POST("/api/v1/bookings/{booking_id}/review", {
      params: { path: { booking_id: bookingId } },
      body: { rating: stars, comment: comment.trim() },
    });
    setSubmitting(false);
    if (error) {
      toast(errorMessage(error));
      return;
    }
    setOpen(false);
    toast("Thanks! Your review is published.");
    router.refresh();
  }

  const shown = hover || stars;
  return (
    <div className="py-5">
      <p className="text-base font-semibold">How was your stay in {city}?</p>
      <p className="mb-4 text-sm text-grey">Your review helps future guests and your host.</p>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-ink px-6 py-3 text-base font-semibold hover:bg-wash"
      >
        Write a review
      </button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Write a review"
        footer={
          <button
            onClick={submit}
            disabled={!ready || submitting}
            className="btn-brand w-full rounded-lg py-3 text-base disabled:opacity-50"
          >
            {submitting ? "Publishing…" : "Publish review"}
          </button>
        }
      >
        <p className="mb-2 text-base font-semibold">Overall rating</p>
        <div className="flex items-center gap-3" onMouseLeave={() => setHover(0)}>
          <div role="radiogroup" aria-label="Overall rating" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={stars === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setStars(n)}
                onMouseEnter={() => setHover(n)}
                className="rounded p-0.5"
              >
                <Star
                  className={cn("size-8", n <= shown ? "fill-ink text-ink" : "text-line")}
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>
          <span className="text-sm text-grey">{LABELS[shown]}</span>
        </div>
        <label htmlFor="review-comment" className="mt-6 mb-2 block text-base font-semibold">
          Tell guests about your stay
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, MAX_LENGTH))}
          rows={6}
          placeholder="What did you love? What could the host improve?"
          className="w-full resize-none rounded-lg border border-line p-3 text-base outline-none focus:border-ink"
        />
        <p className="mt-1 text-right text-xs text-grey">
          {comment.trim().length < MIN_LENGTH
            ? `At least ${MIN_LENGTH} characters`
            : `${comment.length}/${MAX_LENGTH}`}
        </p>
      </Modal>
    </div>
  );
}
