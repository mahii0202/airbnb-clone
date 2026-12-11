"use client";

import { ArrowDown, ArrowUp, ImageUp, Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import type { Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { uploadPhoto } from "@/lib/upload";

type Amenity = Schemas["AmenityOut"];
export type PlaceType = Schemas["ListingIn"]["place_type"];
export type Photo = { url: string; alt: string };

export const PLACE_TYPES: { value: PlaceType; label: string; hint: string }[] = [
  {
    value: "entire_home",
    label: "An entire place",
    hint: "Guests have the whole place to themselves.",
  },
  {
    value: "private_room",
    label: "A room",
    hint: "Guests have their own room in a home, plus access to shared spaces.",
  },
  {
    value: "shared_room",
    label: "A shared room",
    hint: "Guests sleep in a room or common area that may be shared with others.",
  },
];

/** Everything a host fills in. Prices are typed in rupees and sent as paise. */
export type ListingForm = {
  title: string;
  description: string;
  place_type: PlaceType;
  property_type: string;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  pets_allowed: boolean;
  price: string;
  cleaning: string;
  street_address: string;
  postal_code: string;
  city: string;
  region: string;
  country: string;
  lat: number | null;
  lng: number | null;
  photos: Photo[];
  amenities: string[];
  categories: string[];
};

export const EMPTY_FORM: ListingForm = {
  title: "",
  description: "",
  place_type: "entire_home",
  property_type: "",
  max_guests: 2,
  bedrooms: 1,
  beds: 1,
  bathrooms: 1,
  pets_allowed: false,
  price: "",
  cleaning: "",
  street_address: "",
  postal_code: "",
  city: "",
  region: "",
  country: "India",
  lat: null,
  lng: null,
  photos: [],
  amenities: [],
  categories: [],
};

export const POSTAL_CODE = /^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/;

/** The request body for POST/PATCH /listings. */
export function toListingBody(form: ListingForm) {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    place_type: form.place_type,
    property_type: form.property_type,
    max_guests: form.max_guests,
    bedrooms: form.bedrooms,
    beds: form.beds,
    bathrooms: form.bathrooms,
    pets_allowed: form.pets_allowed,
    price_per_night: Math.round(Number(form.price) * 100),
    cleaning_fee: Math.round(Number(form.cleaning || 0) * 100),
    street_address: form.street_address.trim(),
    postal_code: form.postal_code.trim(),
    city: form.city.trim(),
    region: form.region.trim(),
    country: form.country.trim(),
    lat: form.lat!,
    lng: form.lng!,
    photos: form.photos,
    amenities: form.amenities,
    categories: form.categories,
  };
}

export const inputClass =
  "w-full rounded-lg border border-[#b0b0b0] px-4 py-3 text-base outline-none focus:border-ink focus:ring-1 focus:ring-ink";

export const pillClass = (on: boolean) =>
  cn(
    "rounded-full border px-4 py-2 text-sm transition-colors",
    on ? "border-ink bg-wash font-semibold" : "border-line hover:border-ink",
  );

export function Counter({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const btn =
    "flex size-8 items-center justify-center rounded-full border border-[#b0b0b0] disabled:border-line-soft disabled:text-line";
  return (
    <div className="flex items-center justify-between py-4">
      <span className="text-base">{label}</span>
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          className={btn}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <Minus className="size-3.5" />
        </button>
        <span className="w-6 text-center">{value}</span>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          className={btn}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

/** Address fields shared by the setup flow and the editor. */
export function AddressFields({
  form,
  onChange,
}: {
  form: ListingForm;
  onChange: (patch: Partial<ListingForm>) => void;
}) {
  const field = (
    key: "street_address" | "city" | "region" | "postal_code" | "country",
    label: string,
    extra?: { autoComplete?: string; className?: string },
  ) => (
    <label className={extra?.className}>
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <input
        className={inputClass}
        value={form[key]}
        autoComplete={extra?.autoComplete}
        maxLength={key === "postal_code" ? 12 : key === "street_address" ? 200 : 100}
        onChange={(e) => onChange({ [key]: e.target.value })}
      />
    </label>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("street_address", "Street address", {
        autoComplete: "street-address",
        className: "sm:col-span-2",
      })}
      {field("city", "City / town", { autoComplete: "address-level2" })}
      {field("region", "State / region", { autoComplete: "address-level1" })}
      {field("postal_code", "PIN / postal code", { autoComplete: "postal-code" })}
      {field("country", "Country", { autoComplete: "country-name" })}
    </div>
  );
}

/** Upload, link, reorder and remove photos. The first photo is the cover. */
export function PhotoManager({
  photos,
  onChange,
  altText,
  onUploadingChange,
}: {
  photos: Photo[];
  onChange: (update: (photos: Photo[]) => Photo[]) => void;
  altText: string;
  onUploadingChange?: (busy: boolean) => void;
}) {
  const [newPhoto, setNewPhoto] = useState("");
  const [uploading, setUploading] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);

  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 20 - photos.length);
    event.target.value = ""; // choosing the same file again should work
    if (!files.length) return;
    setUploading((n) => n + files.length);
    onUploadingChange?.(true);
    await Promise.all(
      files.map(async (file) => {
        try {
          const url = await uploadPhoto(file);
          onChange((list) => [...list, { url, alt: altText }]);
        } catch (e) {
          toast(e instanceof Error ? e.message : "Upload failed. Please try again.");
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );
    onUploadingChange?.(false);
  }

  const move = (from: number, to: number) =>
    onChange((list) => {
      const next = [...list];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        {photos.map((photo, i) => (
          <div
            key={`${photo.url}-${i}`}
            className={cn(
              "group relative overflow-hidden rounded-xl bg-wash",
              i === 0 ? "aspect-[3/2] sm:col-span-2" : "aspect-[4/3]",
            )}
          >
            <Image
              src={photo.url}
              alt=""
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
            {i === 0 ? (
              <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-sm font-semibold shadow-sm">
                Cover photo
              </span>
            ) : null}
            <div className="absolute top-3 right-3 flex gap-1">
              {[
                { label: "Move earlier", icon: ArrowUp, disabled: i === 0, to: i - 1 },
                {
                  label: "Move later",
                  icon: ArrowDown,
                  disabled: i === photos.length - 1,
                  to: i + 1,
                },
              ].map(({ label, icon: Icon, disabled, to }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  disabled={disabled}
                  onClick={() => move(i, to)}
                  className="flex size-8 items-center justify-center rounded-full bg-white/95 shadow-sm disabled:hidden"
                >
                  <Icon className="size-4" />
                </button>
              ))}
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => onChange((list) => list.filter((_, j) => j !== i))}
                className="flex size-8 items-center justify-center rounded-full bg-white/95 shadow-sm"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={addFiles}
      />
      <button
        type="button"
        disabled={uploading > 0 || photos.length >= 20}
        onClick={() => fileInput.current?.click()}
        className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-grey py-10 text-base font-semibold hover:bg-wash disabled:opacity-50"
      >
        <ImageUp className="size-8" strokeWidth={1.5} />
        {uploading > 0
          ? `Uploading ${uploading} photo${uploading > 1 ? "s" : ""}…`
          : "Upload photos from your device"}
        <span className="text-sm font-normal text-grey">JPEG, PNG or WebP · up to 20 photos</span>
      </button>

      <p className="mt-4 mb-2 text-sm text-grey">Or add a photo link</p>
      <div className="flex gap-3">
        <input
          className={inputClass}
          placeholder="https://images.example.com/photo.jpg"
          value={newPhoto}
          onChange={(e) => setNewPhoto(e.target.value)}
        />
        <button
          type="button"
          disabled={!/^(https?:\/\/|\/)\S+$/.test(newPhoto.trim()) || photos.length >= 20}
          onClick={() => {
            const url = newPhoto.trim();
            onChange((list) => [...list, { url, alt: altText }]);
            setNewPhoto("");
          }}
          className="shrink-0 rounded-lg border border-ink px-5 text-base font-semibold hover:bg-wash disabled:opacity-40"
        >
          Add
        </button>
      </div>
    </div>
  );
}

/** Amenity pills grouped like Airbnb's amenity list. */
export function AmenityPicker({
  amenities,
  selected,
  onToggle,
}: {
  amenities: Amenity[];
  selected: string[];
  onToggle: (code: string) => void;
}) {
  const groups = [...new Set(amenities.map((a) => a.group))];
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-3 text-base font-semibold">{group}</p>
          <div className="flex flex-wrap gap-3">
            {amenities
              .filter((a) => a.group === group)
              .map((a) => (
                <button
                  type="button"
                  key={a.code}
                  onClick={() => onToggle(a.code)}
                  aria-pressed={selected.includes(a.code)}
                  className={pillClass(selected.includes(a.code))}
                >
                  {a.name}
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
