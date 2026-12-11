"use client";

import { MapPin, Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { DateRange } from "react-day-picker";

import { api, type Schemas } from "@/lib/api/client";
import { formatShort, fromISODate, toISODate } from "@/lib/dates";
import { guestLabel, parseSearch, toQuery } from "@/lib/search";
import { cn } from "@/lib/utils";

import { GuestStepper, type Guests } from "./guest-stepper";
import { RangeCalendar } from "./range-calendar";

type Panel = "where" | "when" | "who" | null;
type Destination = Schemas["DestinationOut"];

// Loaded once per page view and shared by every search bar instance.
let destinationsCache: Promise<Destination[]> | null = null;
function loadDestinations() {
  destinationsCache ??= api.GET("/api/v1/destinations").then(({ data }) => data ?? []);
  return destinationsCache;
}

/** Big Where / When / Who search bar with its popover panels. */
export function SearchBar({ autoFocus, onDone }: { autoFocus?: Panel; onDone?: () => void }) {
  const router = useRouter();
  const current = parseSearch(Object.fromEntries(useSearchParams().entries()));

  const [panel, setPanel] = useState<Panel>(autoFocus ?? null);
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
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const whereRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDestinations().then(setDestinations);
  }, []);

  useEffect(() => {
    if (panel === "where") whereRef.current?.focus();
  }, [panel]);

  // Close the open panel on a click outside the bar or on Escape.
  useEffect(() => {
    if (!panel) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPanel(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [panel]);

  function submit() {
    const checkIn = range?.from ? toISODate(range.from) : undefined;
    const checkOut = range?.to ? toISODate(range.to) : undefined;
    // Keep any filters already applied, but start again from page 1.
    const query = toQuery({
      ...current,
      location: location.trim() || undefined,
      check_in: checkIn && checkOut ? checkIn : undefined,
      check_out: checkIn && checkOut ? checkOut : undefined,
      ...guests,
      page: 1,
    });
    setPanel(null);
    onDone?.();
    router.push(query ? `/?${query}` : "/");
  }

  const typed = location.trim().toLowerCase();
  const suggestions = typed
    ? destinations.filter((d) => `${d.city} ${d.region} ${d.country}`.toLowerCase().includes(typed))
    : destinations;

  const guestText = guestLabel(guests);
  const segment = (name: Exclude<Panel, null>) =>
    cn(
      "relative flex h-full flex-col justify-center rounded-full px-8 text-left transition-colors",
      panel === name ? "bg-white shadow-[0_6px_20px_rgb(0_0_0/0.2)]" : "hover:bg-[#ebebeb]",
      panel && panel !== name && "hover:bg-[#dddddd]",
    );
  const label = "text-xs font-semibold text-ink";
  const placeholder = "truncate text-sm text-grey";

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[850px]">
      <div
        role="search"
        className={cn(
          "grid h-16 grid-cols-[1fr_1fr_1fr] items-center rounded-full border border-line shadow-search",
          panel ? "bg-[#ebebeb]" : "bg-white",
        )}
      >
        <div className={segment("where")} onClick={() => setPanel("where")}>
          <label htmlFor="search-where" className={label}>
            Where
          </label>
          <input
            id="search-where"
            ref={whereRef}
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPanel("where");
            }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Search destinations"
            autoComplete="off"
            className="w-full truncate bg-transparent text-sm text-ink outline-none placeholder:text-grey"
          />
          {location && panel === "where" ? (
            <button
              aria-label="Clear destination"
              onClick={(e) => {
                e.stopPropagation();
                setLocation("");
              }}
              className="absolute right-4 flex size-6 items-center justify-center rounded-full bg-[#ebebeb]"
            >
              <X className="size-3" strokeWidth={3} />
            </button>
          ) : null}
        </div>

        <button type="button" className={segment("when")} onClick={() => setPanel("when")}>
          <span className={label}>When</span>
          <span className={cn(placeholder, range?.from && "text-ink")}>
            {range?.from
              ? `${formatShort(toISODate(range.from))}${range.to ? ` – ${formatShort(toISODate(range.to))}` : ""}`
              : "Add dates"}
          </span>
        </button>

        <div className={cn(segment("who"), "pr-2")}>
          <button
            type="button"
            className="flex h-full flex-1 flex-col justify-center text-left"
            onClick={() => setPanel("who")}
          >
            <span className={label}>Who</span>
            <span className={cn(placeholder, guestText && "text-ink")}>
              {guestText || "Add guests"}
            </span>
          </button>
          <button
            type="button"
            onClick={submit}
            aria-label="Search"
            className={cn(
              "btn-brand absolute top-1/2 right-2 flex h-12 -translate-y-1/2 items-center justify-center gap-2 rounded-full transition-all",
              panel ? "px-4" : "w-12",
            )}
          >
            <Search className="size-4" strokeWidth={3} />
            {panel ? <span className="pr-1 text-base">Search</span> : null}
          </button>
        </div>
      </div>

      {panel === "where" ? (
        <div className="absolute top-[calc(100%+12px)] left-0 z-50 max-h-[480px] w-[425px] overflow-y-auto rounded-[32px] bg-white py-6 shadow-[0_8px_28px_rgb(0_0_0/0.28)]">
          <p className="px-8 pb-2 text-xs font-semibold">
            {typed ? "Destinations" : "Suggested destinations"}
          </p>
          {suggestions.length === 0 ? (
            <p className="px-8 py-3 text-sm text-grey">
              No homes there yet. Press Search to look anyway.
            </p>
          ) : null}
          {suggestions.slice(0, 10).map((d) => (
            <button
              key={`${d.city}-${d.country}`}
              type="button"
              onClick={() => {
                setLocation(d.city);
                setPanel("when");
              }}
              className="flex w-full items-center gap-4 px-8 py-2 text-left hover:bg-wash"
            >
              <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#ebebeb]">
                <MapPin className="size-6 text-ink" strokeWidth={1.5} />
              </span>
              <span>
                <span className="block text-base">
                  {d.city}, {d.country === "India" ? d.region : d.country}
                </span>
                <span className="block text-sm text-grey">
                  {d.listing_count} home{d.listing_count > 1 ? "s" : ""}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {panel === "when" ? (
        <div className="absolute top-[calc(100%+12px)] left-1/2 z-50 -translate-x-1/2 rounded-[32px] bg-white px-8 py-8 shadow-[0_8px_28px_rgb(0_0_0/0.28)]">
          <RangeCalendar
            value={range}
            onChange={(next) => {
              setRange(next);
              if (next?.from && next.to && next.from.getTime() !== next.to.getTime())
                setPanel("who");
            }}
          />
          {range?.from ? (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setRange(undefined)}
                className="text-sm font-semibold underline"
              >
                Clear dates
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {panel === "who" ? (
        <div className="absolute top-[calc(100%+12px)] right-0 z-50 w-[425px] rounded-[32px] bg-white px-8 py-6 shadow-[0_8px_28px_rgb(0_0_0/0.28)]">
          <GuestStepper value={guests} onChange={setGuests} />
        </div>
      ) : null}
    </div>
  );
}

/** The small "Anywhere | Anytime | Add guests" pill shown when the header is collapsed. */
export function CompactSearch({ onOpen }: { onOpen: (panel: Exclude<Panel, null>) => void }) {
  const s = parseSearch(Object.fromEntries(useSearchParams().entries()));
  const when =
    s.check_in && s.check_out
      ? `${formatShort(s.check_in)} – ${formatShort(s.check_out)}`
      : "Anytime";
  const who = guestLabel(s) || "Add guests";
  const part = "truncate px-4 text-sm font-semibold text-ink";

  return (
    <div className="flex h-12 items-center rounded-full border border-line bg-white pr-2 pl-2 shadow-search transition-shadow hover:shadow-card">
      <button type="button" onClick={() => onOpen("where")} className={cn(part, "max-w-48")}>
        {s.location ? `Homes in ${s.location}` : "Anywhere"}
      </button>
      <span className="h-6 w-px bg-line" />
      <button type="button" onClick={() => onOpen("when")} className={part}>
        {when}
      </button>
      <span className="h-6 w-px bg-line" />
      <button
        type="button"
        onClick={() => onOpen("who")}
        className={cn(part, !guestLabel(s) && "font-normal text-grey")}
      >
        {who}
      </button>
      <button
        type="button"
        aria-label="Search"
        onClick={() => onOpen("where")}
        className="btn-brand flex size-8 items-center justify-center rounded-full"
      >
        <Search className="size-3.5" strokeWidth={3} />
      </button>
    </div>
  );
}
