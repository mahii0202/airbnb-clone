"use client";

import { MapPin, Search, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { DateRange } from "react-day-picker";

import { api, type Schemas } from "@/lib/api/client";
import { formatShort, fromISODate, toISODate } from "@/lib/dates";
import { guestLabel, parseSearch, toQuery } from "@/lib/search";
import { cn } from "@/lib/utils";

import { GuestStepper, type Guests } from "./guest-stepper";
import { RangeCalendar } from "./range-calendar";

type Step = "where" | "when" | "who";

/** Phones: a single "Where to?" pill that opens a full-screen, step-by-step search. */
export function MobileSearch() {
  const router = useRouter();
  const current = parseSearch(Object.fromEntries(useSearchParams().entries()));
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("where");
  const [location, setLocation] = useState(current.location ?? "");
  const [range, setRange] = useState<DateRange | undefined>(() => {
    const from = fromISODate(current.check_in);
    return from ? { from, to: fromISODate(current.check_out) } : undefined;
  });
  const [guests, setGuests] = useState<Guests>({
    adults: current.adults,
    children: current.children,
    infants: current.infants,
    pets: current.pets,
  });
  const [destinations, setDestinations] = useState<Schemas["DestinationOut"][]>([]);

  useEffect(() => {
    if (!open || destinations.length) return;
    api.GET("/api/v1/destinations").then(({ data }) => setDestinations(data ?? []));
  }, [open, destinations.length]);

  function submit() {
    const checkIn = range?.from ? toISODate(range.from) : undefined;
    const checkOut = range?.to ? toISODate(range.to) : undefined;
    const query = toQuery({
      ...current,
      location: location.trim() || undefined,
      check_in: checkIn && checkOut ? checkIn : undefined,
      check_out: checkIn && checkOut ? checkOut : undefined,
      ...guests,
      page: 1,
    });
    setOpen(false);
    router.push(query ? `/?${query}` : "/");
  }

  const typed = location.trim().toLowerCase();
  const suggestions = destinations
    .filter((d) => !typed || `${d.city} ${d.region} ${d.country}`.toLowerCase().includes(typed))
    .slice(0, 6);
  const card = "rounded-3xl bg-white p-6 shadow-[0_6px_20px_rgb(0_0_0/0.15)]";
  const collapsed =
    "flex w-full justify-between rounded-2xl bg-white px-5 py-4 text-sm shadow-[0_2px_8px_rgb(0_0_0/0.1)]";
  const dates =
    range?.from && range.to
      ? `${formatShort(toISODate(range.from))} – ${formatShort(toISODate(range.to))}`
      : "Add dates";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-14 w-full items-center justify-center gap-3 rounded-full border border-line bg-white text-sm font-semibold shadow-search"
      >
        <Search className="size-4" strokeWidth={2.5} />
        {current.location ? `Homes in ${current.location}` : "Where to?"}
      </button>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-wash"
          >
            <div className="flex items-center p-4">
              <DialogPrimitive.Close
                aria-label="Close"
                className="flex size-9 items-center justify-center rounded-full border border-line bg-white"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
              <DialogPrimitive.Title className="flex-1 pr-9 text-center text-base font-semibold">
                Homes
              </DialogPrimitive.Title>
            </div>

            <div className="flex-1 space-y-3 px-3 pb-28">
              {step === "where" ? (
                <section className={card}>
                  <h2 className="mb-4 text-[22px] font-semibold">Where to?</h2>
                  <input
                    autoFocus
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Search destinations"
                    className="w-full rounded-xl border border-[#b0b0b0] px-4 py-3.5 text-base outline-none focus:border-ink"
                  />
                  <div className="mt-4 space-y-1">
                    {suggestions.map((d) => (
                      <button
                        key={`${d.city}-${d.country}`}
                        onClick={() => {
                          setLocation(d.city);
                          setStep("when");
                        }}
                        className="flex w-full items-center gap-4 rounded-xl py-2 text-left"
                      >
                        <span className="flex size-12 items-center justify-center rounded-xl bg-[#ebebeb]">
                          <MapPin className="size-5" strokeWidth={1.5} />
                        </span>
                        <span className="text-base">
                          {d.city}, {d.country === "India" ? d.region : d.country}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ) : (
                <button className={collapsed} onClick={() => setStep("where")}>
                  <span className="text-grey">Where</span>
                  <span className="font-semibold">{location || "I'm flexible"}</span>
                </button>
              )}

              {step === "when" ? (
                <section className={card}>
                  <h2 className="mb-4 text-[22px] font-semibold">When&apos;s your trip?</h2>
                  <RangeCalendar
                    months={1}
                    value={range}
                    onChange={(next) => {
                      setRange(next);
                      if (next?.from && next.to && next.to > next.from) setStep("who");
                    }}
                  />
                </section>
              ) : (
                <button className={collapsed} onClick={() => setStep("when")}>
                  <span className="text-grey">When</span>
                  <span className="font-semibold">{dates}</span>
                </button>
              )}

              {step === "who" ? (
                <section className={card}>
                  <h2 className="mb-4 text-[22px] font-semibold">Who&apos;s coming?</h2>
                  <GuestStepper value={guests} onChange={setGuests} />
                </section>
              ) : (
                <button className={collapsed} onClick={() => setStep("who")}>
                  <span className="text-grey">Who</span>
                  <span className="font-semibold">{guestLabel(guests) || "Add guests"}</span>
                </button>
              )}
            </div>

            <div className="fixed inset-x-0 bottom-0 flex items-center justify-between border-t border-line bg-white px-6 py-4">
              <button
                onClick={() => {
                  setLocation("");
                  setRange(undefined);
                  setGuests({ adults: 0, children: 0, infants: 0, pets: 0 });
                  setStep("where");
                }}
                className="text-base font-semibold underline"
              >
                Clear all
              </button>
              <button
                onClick={submit}
                className={cn("btn-brand flex items-center gap-2 rounded-lg px-6 py-3 text-base")}
              >
                <Search className="size-4" strokeWidth={3} /> Search
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
