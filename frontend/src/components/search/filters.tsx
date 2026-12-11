"use client";

import { Minus, Plus, SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Modal } from "@/components/modal";
import { api, type Schemas } from "@/lib/api/client";
import { propertyName } from "@/lib/labels";
import { apiQuery, parseSearch, toQuery, type SearchState } from "@/lib/search";
import { cn } from "@/lib/utils";

type Amenity = Schemas["AmenityOut"];

// Quick toggles shown as pills next to the Filters button.
const QUICK_AMENITIES = [
  "kitchen",
  "wifi",
  "washer",
  "free_parking",
  "ac",
  "pool",
  "tv",
  "workspace",
  "pets_allowed",
];

const PROPERTY_TYPES = ["house", "apartment", "villa", "cottage", "cabin", "guesthouse", "haveli"];

const PLACE_TYPES = [
  { value: undefined, label: "Any type" },
  { value: "private_room", label: "Room" },
  { value: "entire_home", label: "Entire home" },
];

function activeFilterCount(s: SearchState) {
  return (
    (s.place_type ? 1 : 0) +
    (s.min_price || s.max_price ? 1 : 0) +
    (s.bedrooms ? 1 : 0) +
    s.amenities.length +
    s.property_type.length
  );
}

const pill = (on: boolean) =>
  cn(
    "shrink-0 rounded-full border px-4 py-2 text-sm whitespace-nowrap transition-colors",
    on ? "border-ink bg-wash font-semibold" : "border-line hover:border-ink",
  );

/** Row of pills under the header: Filters (opens the modal) and quick amenity toggles. */
export function FilterBar({ amenities }: { amenities: Amenity[] }) {
  const router = useRouter();
  const state = parseSearch(Object.fromEntries(useSearchParams().entries()));
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(state);
  const byCode = new Map(amenities.map((a) => [a.code, a]));

  function toggleAmenity(code: string) {
    const has = state.amenities.includes(code);
    const next = has ? state.amenities.filter((c) => c !== code) : [...state.amenities, code];
    router.push(`/?${toQuery({ ...state, amenities: next, page: 1 })}`);
  }

  return (
    <>
      <div className="flex [scrollbar-width:none] items-center gap-3 overflow-x-auto pb-1">
        <button
          onClick={() => setOpen(true)}
          className={cn(pill(count > 0), "flex items-center gap-2")}
        >
          <SlidersHorizontal className="size-4" />
          Filters
          {count ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-ink text-xs text-white">
              {count}
            </span>
          ) : null}
        </button>
        <span className="h-8 w-px shrink-0 bg-line" />
        {QUICK_AMENITIES.filter((code) => byCode.has(code)).map((code) => (
          <button
            key={code}
            onClick={() => toggleAmenity(code)}
            aria-pressed={state.amenities.includes(code)}
            className={pill(state.amenities.includes(code))}
          >
            {code === "pets_allowed" ? "Allows pets" : byCode.get(code)!.name}
          </button>
        ))}
      </div>
      {open ? (
        <FiltersModal state={state} amenities={amenities} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

function FiltersModal({
  state,
  amenities,
  onClose,
}: {
  state: SearchState;
  amenities: Amenity[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<SearchState>({ ...state, page: 1 });
  const [total, setTotal] = useState<number | null>(null);

  // Live "Show N places" count, fetched shortly after the filters stop changing.
  useEffect(() => {
    const timer = setTimeout(async () => {
      const { data } = await api.GET("/api/v1/listings", {
        params: { query: { ...apiQuery(draft, 1), page: 1 } },
      });
      setTotal(data ? data.total : null);
    }, 250);
    return () => clearTimeout(timer);
  }, [draft]);

  const set = (patch: Partial<SearchState>) => setDraft((d) => ({ ...d, ...patch }));
  const toggle = (key: "amenities" | "property_type", value: string) =>
    set({
      [key]: draft[key].includes(value)
        ? draft[key].filter((v) => v !== value)
        : [...draft[key], value],
    });

  function apply() {
    router.push(`/?${toQuery(draft)}`);
    onClose();
  }

  const groups = [...new Set(amenities.map((a) => a.group))];
  const section = "border-b border-line-soft py-8 first:pt-0 last:border-0";
  const heading = "mb-6 text-[22px] font-semibold";
  const bedroomOptions = [undefined, 1, 2, 3, 4, 5, 6];

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title="Filters"
      className="max-w-[780px]"
      footer={
        <div className="flex items-center justify-between">
          <button
            onClick={() =>
              set({
                place_type: undefined,
                min_price: undefined,
                max_price: undefined,
                bedrooms: undefined,
                amenities: [],
                property_type: [],
              })
            }
            className="rounded-lg px-2 py-2 text-base font-semibold underline hover:bg-wash"
          >
            Clear all
          </button>
          <button
            onClick={apply}
            className="rounded-lg bg-ink px-6 py-3.5 text-base font-semibold text-white hover:bg-black"
          >
            {total === null ? "Show places" : `Show ${total} place${total === 1 ? "" : "s"}`}
          </button>
        </div>
      }
    >
      <section className={section}>
        <h3 className={heading}>Type of place</h3>
        <div className="grid grid-cols-3 rounded-2xl border border-line p-1">
          {PLACE_TYPES.map((t) => (
            <button
              key={t.label}
              onClick={() => set({ place_type: t.value })}
              className={cn(
                "rounded-xl py-3 text-base",
                draft.place_type === t.value
                  ? "border-2 border-ink bg-wash font-semibold"
                  : "hover:bg-wash",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className={section}>
        <h3 className={heading}>Price range</h3>
        <p className="-mt-4 mb-6 text-sm text-grey">Nightly prices before fees and taxes</p>
        <div className="flex items-center gap-4">
          {(["min_price", "max_price"] as const).map((key) => (
            <label
              key={key}
              className="flex-1 rounded-xl border border-[#b0b0b0] px-4 py-2 focus-within:border-ink"
            >
              <span className="block text-xs text-grey">
                {key === "min_price" ? "Minimum" : "Maximum"}
              </span>
              <span className="flex items-center gap-1">
                ₹
                <input
                  inputMode="numeric"
                  value={draft[key] ?? ""}
                  placeholder={key === "min_price" ? "0" : "Any"}
                  onChange={(e) => {
                    const n = Number(e.target.value.replace(/\D/g, ""));
                    set({ [key]: n || undefined });
                  }}
                  className="w-full bg-transparent text-base outline-none"
                />
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className={section}>
        <h3 className={heading}>Rooms and beds</h3>
        <div className="flex items-center justify-between">
          <span className="text-base">Bedrooms</span>
          <div className="flex items-center gap-4">
            <button
              aria-label="Fewer bedrooms"
              disabled={!draft.bedrooms}
              onClick={() => set({ bedrooms: (draft.bedrooms ?? 0) - 1 || undefined })}
              className="flex size-8 items-center justify-center rounded-full border border-[#b0b0b0] disabled:border-line-soft disabled:text-line"
            >
              <Minus className="size-3.5" />
            </button>
            <span className="w-10 text-center">
              {draft.bedrooms ? `${draft.bedrooms}+` : "Any"}
            </span>
            <button
              aria-label="More bedrooms"
              disabled={(draft.bedrooms ?? 0) >= bedroomOptions.length - 1}
              onClick={() => set({ bedrooms: (draft.bedrooms ?? 0) + 1 })}
              className="flex size-8 items-center justify-center rounded-full border border-[#b0b0b0] disabled:border-line-soft disabled:text-line"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        </div>
      </section>

      <section className={section}>
        <h3 className={heading}>Amenities</h3>
        {groups.map((group) => (
          <div key={group} className="mb-6 last:mb-0">
            <p className="mb-3 text-base font-semibold">{group}</p>
            <div className="flex flex-wrap gap-3">
              {amenities
                .filter((a) => a.group === group)
                .map((a) => (
                  <button
                    key={a.code}
                    onClick={() => toggle("amenities", a.code)}
                    aria-pressed={draft.amenities.includes(a.code)}
                    className={pill(draft.amenities.includes(a.code))}
                  >
                    {a.name}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </section>

      <section className={section}>
        <h3 className={heading}>Property type</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PROPERTY_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => toggle("property_type", type)}
              aria-pressed={draft.property_type.includes(type)}
              className={cn(
                "rounded-xl border p-4 text-left text-base",
                draft.property_type.includes(type)
                  ? "border-2 border-ink bg-wash font-semibold"
                  : "border-line hover:border-ink",
              )}
            >
              {propertyName(type)}
            </button>
          ))}
        </div>
      </section>
    </Modal>
  );
}
