"use client";

import { Share } from "lucide-react";
import { toast } from "sonner";

import { useApp } from "@/components/providers";

/** Share (copies the link) and Save (wishlist) next to the listing title. */
export function RoomActions({ listingId }: { listingId: number }) {
  const { savedIds, toggleSaved } = useApp();
  const saved = savedIds.has(listingId);
  const button =
    "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold underline hover:bg-wash";

  return (
    <div className="flex shrink-0 gap-2">
      <button
        className={button}
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          toast("Link copied");
        }}
      >
        <Share className="size-4" /> Share
      </button>
      <button className={button} onClick={() => void toggleSaved(listingId)} aria-pressed={saved}>
        <svg viewBox="0 0 32 32" className="size-4" aria-hidden="true">
          <path
            d="M16 28c7-4.73 14-10 14-17a6.98 6.98 0 0 0-7-7c-1.8 0-3.58.68-4.95 2.05L16 8.1l-2.05-2.05a6.98 6.98 0 0 0-9.9 0A6.98 6.98 0 0 0 2 11c0 7 7 12.27 14 17z"
            className={saved ? "fill-rausch stroke-rausch" : "fill-none stroke-ink"}
            strokeWidth="2.5"
          />
        </svg>
        {saved ? "Saved" : "Save"}
      </button>
    </div>
  );
}
