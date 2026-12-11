"use client";

import { useApp } from "@/components/providers";
import { cn } from "@/lib/utils";

export function HeartButton({ listingId, className }: { listingId: number; className?: string }) {
  const { savedIds, toggleSaved } = useApp();
  const saved = savedIds.has(listingId);

  return (
    <button
      type="button"
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault(); // the heart sits inside the card's link
        e.stopPropagation();
        void toggleSaved(listingId);
      }}
      className={cn("transition-transform active:scale-90", className)}
    >
      <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true">
        <path
          d="M16 28c7-4.73 14-10 14-17a6.98 6.98 0 0 0-7-7c-1.8 0-3.58.68-4.95 2.05L16 8.1l-2.05-2.05a6.98 6.98 0 0 0-9.9 0A6.98 6.98 0 0 0 2 11c0 7 7 12.27 14 17z"
          className={saved ? "fill-rausch" : "fill-black/50"}
          stroke="white"
          strokeWidth="2"
        />
      </svg>
    </button>
  );
}
