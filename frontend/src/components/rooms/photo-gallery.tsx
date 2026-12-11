"use client";

import { ChevronLeft, Grip } from "lucide-react";
import Image from "next/image";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useState } from "react";

import { APP_NAME } from "@/config/site";
import type { Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Photo = Schemas["PhotoOut"];

/** One large photo and four small ones; "Show all photos" opens a full-screen list. */
export function PhotoGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [open, setOpen] = useState(false);
  const shown = photos.slice(0, 5);
  const tile = "relative block overflow-hidden bg-wash hover:brightness-90 transition-[filter]";

  return (
    <>
      <div
        className={cn(
          "relative grid h-[300px] gap-2 overflow-hidden rounded-xl md:h-[min(560px,45vw)]",
          shown.length >= 5 ? "md:grid-cols-4 md:grid-rows-2" : "grid-cols-1",
        )}
      >
        {shown.map((photo, i) => (
          <button
            key={photo.url + i}
            onClick={() => setOpen(true)}
            className={cn(
              tile,
              i === 0 && "md:col-span-2 md:row-span-2",
              i > 0 && "hidden md:block",
              shown.length < 5 && i > 0 && "md:hidden",
            )}
          >
            <Image
              src={photo.url}
              alt={photo.alt}
              fill
              priority={i === 0}
              sizes={i === 0 ? "(min-width: 744px) 50vw, 100vw" : "25vw"}
              className="object-cover"
            />
          </button>
        ))}
        <button
          onClick={() => setOpen(true)}
          className="absolute right-6 bottom-6 flex items-center gap-2 rounded-lg border border-ink bg-white px-4 py-1.5 text-sm font-semibold hover:bg-wash"
        >
          <Grip className="size-4" /> Show all photos
        </button>
      </div>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 overflow-y-auto bg-white data-open:animate-in data-open:slide-in-from-bottom-10"
          >
            <div className="sticky top-0 z-10 flex h-16 items-center bg-white px-6">
              <DialogPrimitive.Close
                aria-label="Close"
                className="flex size-8 items-center justify-center rounded-full hover:bg-wash"
              >
                <ChevronLeft className="size-5" />
              </DialogPrimitive.Close>
              <DialogPrimitive.Title className="sr-only">Photos of {title}</DialogPrimitive.Title>
            </div>
            <div className="mx-auto max-w-3xl space-y-8 px-6 pb-16">
              {photos.map((photo, i) => (
                <figure key={photo.url + i}>
                  <div className="relative aspect-[3/2] overflow-hidden bg-wash">
                    <Image
                      src={photo.url}
                      alt={photo.alt}
                      fill
                      sizes="768px"
                      className="object-cover"
                    />
                  </div>
                  {photo.credit_name ? (
                    <figcaption className="mt-2 text-xs text-grey">
                      Photo by{" "}
                      {photo.credit_url ? (
                        <a
                          href={photo.credit_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                        >
                          {photo.credit_name}
                        </a>
                      ) : (
                        photo.credit_name
                      )}{" "}
                      on{" "}
                      <a
                        href={`https://unsplash.com/?utm_source=${APP_NAME.toLowerCase()}&utm_medium=referral`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Unsplash
                      </a>
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
