"use client";

import { useState } from "react";

import { Modal } from "@/components/modal";
import { api, type Schemas } from "@/lib/api/client";
import { formatRating } from "@/lib/labels";

type Review = Schemas["ReviewOut"];

function ReviewItem({ review, clamp }: { review: Review; clamp?: boolean }) {
  const date = new Date(review.created_at).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });
  return (
    <article>
      <div className="mb-3 flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-ink text-base font-semibold text-white">
          {review.author.name.charAt(0)}
        </span>
        <div>
          <p className="text-base font-semibold">{review.author.name.split(" ")[0]}</p>
          <p className="text-sm text-grey">
            {"★".repeat(review.rating)} · {date}
          </p>
        </div>
      </div>
      <p className={clamp ? "line-clamp-3 text-base" : "text-base"}>{review.comment}</p>
    </article>
  );
}

export function Reviews({
  listingId,
  rating,
  total,
  first,
}: {
  listingId: number;
  rating: number | null;
  total: number;
  first: Review[];
}) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<Review[] | null>(null);

  async function showAll() {
    setOpen(true);
    if (all) return;
    const items: Review[] = [];
    for (let page = 1; items.length < total; page++) {
      const { data } = await api.GET("/api/v1/listings/{listing_id}/reviews", {
        params: { path: { listing_id: listingId }, query: { page, page_size: 50 } },
      });
      if (!data || data.items.length === 0) break;
      items.push(...data.items);
    }
    setAll(items);
  }

  if (total === 0 || rating === null) {
    return (
      <section id="reviews" className="border-b border-line py-12">
        <h2 className="text-[22px] font-semibold">★ New</h2>
        <p className="mt-2 text-base text-grey">No reviews yet.</p>
      </section>
    );
  }

  const heading = `★ ${formatRating(rating)} · ${total} review${total > 1 ? "s" : ""}`;
  return (
    <section id="reviews" className="border-b border-line py-12">
      <h2 className="mb-8 text-[22px] font-semibold">{heading}</h2>
      <div className="grid gap-x-24 gap-y-10 md:grid-cols-2">
        {first.map((review) => (
          <ReviewItem key={review.id} review={review} clamp />
        ))}
      </div>
      {total > first.length ? (
        <button
          onClick={showAll}
          className="mt-10 rounded-lg bg-wash px-6 py-3 text-base font-semibold hover:bg-line-soft"
        >
          Show all {total} reviews
        </button>
      ) : null}
      <Modal open={open} onOpenChange={setOpen} title={heading} className="max-w-[1032px]">
        {all ? (
          <div className="space-y-10">
            {all.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </div>
        ) : (
          <p className="text-grey">Loading reviews…</p>
        )}
      </Modal>
    </section>
  );
}
