"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import type { Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Photo = Schemas["PhotoOut"];

/** Card photo with dots and hover arrows, like Airbnb's result cards. */
export function PhotoCarousel({
  photos,
  sizes,
  className,
}: {
  photos: Photo[];
  sizes: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const count = photos.length;

  function go(step: number, e: React.MouseEvent) {
    e.preventDefault(); // inside the card link
    e.stopPropagation();
    setIndex((i) => Math.min(Math.max(i + step, 0), count - 1));
  }

  const arrow =
    "absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:scale-105 hover:bg-white";

  return (
    <div className={cn("relative overflow-hidden bg-wash", className)}>
      <div
        className="flex h-full transition-transform duration-300 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {photos.map((photo, i) => (
          <div key={photo.url + i} className="relative h-full w-full shrink-0">
            <Image
              src={photo.url}
              alt={photo.alt}
              fill
              sizes={sizes}
              className="object-cover"
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>
      {count > 1 ? (
        <>
          {index > 0 ? (
            <button
              aria-label="Previous photo"
              onClick={(e) => go(-1, e)}
              className={cn(arrow, "left-3")}
            >
              <ChevronLeft className="size-4" strokeWidth={2.5} />
            </button>
          ) : null}
          {index < count - 1 ? (
            <button
              aria-label="Next photo"
              onClick={(e) => go(1, e)}
              className={cn(arrow, "right-3")}
            >
              <ChevronRight className="size-4" strokeWidth={2.5} />
            </button>
          ) : null}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1">
            {photos.slice(0, 5).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "size-1.5 rounded-full bg-white transition-opacity",
                  i === Math.min(index, 4) ? "opacity-100" : "opacity-60",
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
