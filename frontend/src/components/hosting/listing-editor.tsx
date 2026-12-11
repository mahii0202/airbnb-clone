"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { propertyName, PROPERTY_TYPES } from "@/lib/labels";
import { cn } from "@/lib/utils";

import {
  AddressFields,
  AmenityPicker,
  Counter,
  POSTAL_CODE,
  PLACE_TYPES,
  PhotoManager,
  inputClass,
  pillClass,
  toListingBody,
  type ListingForm,
  type PlaceType,
} from "./listing-fields";

type Listing = Schemas["HostListingDetail"];
type Amenity = Schemas["AmenityOut"];
type Category = Schemas["CategoryOut"];

const LocationPicker = dynamic(() => import("./location-picker"), {
  ssr: false,
  loading: () => <div className="h-[360px] animate-pulse rounded-xl bg-wash" />,
});

function formFrom(listing: Listing): ListingForm {
  return {
    title: listing.title,
    description: listing.description,
    place_type: listing.place_type as PlaceType,
    property_type: listing.property_type,
    max_guests: listing.max_guests,
    bedrooms: listing.bedrooms,
    beds: listing.beds,
    bathrooms: listing.bathrooms,
    pets_allowed: listing.pets_allowed,
    price: String(listing.price_per_night / 100),
    cleaning: String(listing.cleaning_fee / 100),
    street_address: listing.street_address ?? "",
    postal_code: listing.postal_code ?? "",
    city: listing.city,
    region: listing.region,
    country: listing.country,
    lat: listing.lat,
    lng: listing.lng,
    photos: listing.photos.map((p) => ({ url: p.url, alt: p.alt })),
    amenities: listing.amenities.map((a) => a.code),
    categories: listing.categories.map((c) => c.code),
  };
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="border-b border-line py-10 first:pt-0">
      <h2 className="text-[22px] font-semibold">{title}</h2>
      {hint ? <p className="mt-1 text-sm text-grey">{hint}</p> : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Editing a published listing: every section on one page with a sticky Save bar.
 * (New listings are created with the step-by-step setup at /become-a-host.) */
export function ListingEditor({
  listing,
  amenities,
  categories,
}: {
  listing: Listing;
  amenities: Amenity[];
  categories: Category[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<ListingForm>(() => formFrom(listing));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<ListingForm>) => setForm((f) => ({ ...f, ...patch }));
  const toggle = (key: "amenities" | "categories", code: string) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(code) ? f[key].filter((c) => c !== code) : [...f[key], code],
    }));

  async function save() {
    setError(null);
    if (form.photos.length === 0) return setError("Add at least one photo.");
    if (form.street_address.trim().length < 3) return setError("Enter the street address.");
    if (!POSTAL_CODE.test(form.postal_code.trim())) return setError("Enter a valid PIN code.");
    if (!Number(form.price)) return setError("Set a nightly price.");

    setSaving(true);
    const { data, error: apiError } = await api.PATCH("/api/v1/listings/{listing_id}", {
      params: { path: { listing_id: listing.id } },
      body: toListingBody(form),
    });
    setSaving(false);
    if (!data) {
      setError(errorMessage(apiError));
      return;
    }
    toast("Changes saved");
    router.push("/hosting");
    router.refresh();
  }

  return (
    <div className="pb-28">
      <h1 className="mb-10 text-[32px] leading-9 font-semibold">Edit your listing</h1>

      <Section title="Title and description">
        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-semibold">Title</span>
          <input
            className={inputClass}
            value={form.title}
            maxLength={120}
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Description</span>
          <textarea
            className={cn(inputClass, "min-h-40")}
            value={form.description}
            maxLength={5000}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>
      </Section>

      <Section title="Property and guest access">
        <label className="mb-6 block">
          <span className="mb-2 block text-sm font-semibold">Property type</span>
          <select
            className={inputClass}
            value={form.property_type}
            onChange={(e) => set({ property_type: e.target.value })}
          >
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {propertyName(t)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-3">
          {PLACE_TYPES.map((t) => (
            <button
              type="button"
              key={t.value}
              onClick={() => set({ place_type: t.value })}
              className={cn(
                "rounded-xl border p-5 text-left",
                form.place_type === t.value
                  ? "border-2 border-ink bg-wash"
                  : "border-line hover:border-ink",
              )}
            >
              <span className="block text-base font-semibold">{t.label}</span>
              <span className="text-sm text-grey">{t.hint}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Rooms and guests">
        <div className="max-w-md divide-y divide-line-soft">
          <Counter
            label="Guests"
            value={form.max_guests}
            min={1}
            max={16}
            onChange={(n) => set({ max_guests: n })}
          />
          <Counter
            label="Bedrooms"
            value={form.bedrooms}
            min={0}
            max={20}
            onChange={(n) => set({ bedrooms: n })}
          />
          <Counter
            label="Beds"
            value={form.beds}
            min={1}
            max={30}
            onChange={(n) => set({ beds: n })}
          />
          <Counter
            label="Bathrooms"
            value={form.bathrooms}
            min={0}
            max={20}
            onChange={(n) => set({ bathrooms: n })}
          />
          <label className="flex items-center justify-between py-4 text-base">
            Pets allowed
            <input
              type="checkbox"
              className="size-5 accent-ink"
              checked={form.pets_allowed}
              onChange={(e) => set({ pets_allowed: e.target.checked })}
            />
          </label>
        </div>
      </Section>

      <Section
        title="Address and location"
        hint="Guests only see the area and an approximate pin. Your full address is shared once they book."
      >
        <AddressFields form={form} onChange={set} />
        <div className="mt-6">
          <LocationPicker lat={form.lat} lng={form.lng} onPick={(lat, lng) => set({ lat, lng })} />
          <p className="mt-2 text-sm text-grey">Click the map to move the pin.</p>
        </div>
      </Section>

      <Section title="Photos" hint="The first photo is the cover. You need at least one.">
        <PhotoManager
          photos={form.photos}
          altText={form.title || "Listing photo"}
          onChange={(update) => setForm((f) => ({ ...f, photos: update(f.photos) }))}
          onUploadingChange={setUploading}
        />
      </Section>

      <Section title="Amenities">
        <AmenityPicker
          amenities={amenities}
          selected={form.amenities}
          onToggle={(code) => toggle("amenities", code)}
        />
      </Section>

      <Section title="Categories" hint="Help guests find your place.">
        <div className="flex flex-wrap gap-3">
          {categories.map((c) => (
            <button
              type="button"
              key={c.code}
              onClick={() => toggle("categories", c.code)}
              aria-pressed={form.categories.includes(c.code)}
              className={pillClass(form.categories.includes(c.code))}
            >
              {c.name}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Pricing" hint="Guests also pay a service fee and any local taxes on top.">
        <div className="grid max-w-md gap-4 sm:grid-cols-2">
          {(
            [
              ["price", "Nightly price"],
              ["cleaning", "Cleaning fee"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <span className="mb-2 block text-sm font-semibold">{label}</span>
              <span className="flex items-center rounded-lg border border-[#b0b0b0] px-4 focus-within:border-ink">
                ₹
                <input
                  inputMode="numeric"
                  className="w-full bg-transparent py-3 pl-1 text-base outline-none"
                  value={form[key]}
                  onChange={(e) => set({ [key]: e.target.value.replace(/[^\d]/g, "") })}
                />
              </span>
            </label>
          ))}
        </div>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-4 md:px-10">
          <Link href="/hosting" className="text-base font-semibold underline">
            Cancel
          </Link>
          {error ? (
            <p role="alert" className="flex-1 text-center text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            onClick={save}
            disabled={saving || uploading}
            className="rounded-lg bg-ink px-8 py-3 text-base font-semibold text-white hover:bg-black disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
