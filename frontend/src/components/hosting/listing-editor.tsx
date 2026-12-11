"use client";

import { ArrowDown, ArrowUp, ImageUp, Minus, Plus, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { propertyName } from "@/lib/labels";
import { uploadPhoto } from "@/lib/upload";
import { cn } from "@/lib/utils";

type Listing = Schemas["ListingDetail"];
type Amenity = Schemas["AmenityOut"];
type Category = Schemas["CategoryOut"];
type PlaceType = Schemas["ListingIn"]["place_type"];

const LocationPicker = dynamic(() => import("./location-picker"), {
  ssr: false,
  loading: () => <div className="h-[360px] animate-pulse rounded-xl bg-wash" />,
});

const PROPERTY_TYPES = [
  "apartment",
  "house",
  "villa",
  "cottage",
  "cabin",
  "bungalow",
  "guesthouse",
  "haveli",
  "loft",
  "farmhouse",
  "houseboat",
  "tent",
];
const PLACE_TYPES: { value: PlaceType; label: string; hint: string }[] = [
  {
    value: "entire_home",
    label: "An entire place",
    hint: "Guests have the whole place to themselves.",
  },
  {
    value: "private_room",
    label: "A room",
    hint: "Guests have their own room and share some areas.",
  },
  {
    value: "shared_room",
    label: "A shared room",
    hint: "Guests sleep in a room or area shared with others.",
  },
];

// Form state. Prices are typed in rupees and sent as paise.
type Form = {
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
  city: string;
  region: string;
  country: string;
  lat: number | null;
  lng: number | null;
  photos: { url: string; alt: string }[];
  amenities: string[];
  categories: string[];
};

function initialForm(listing?: Listing): Form {
  if (!listing) {
    return {
      title: "",
      description: "",
      place_type: "entire_home",
      property_type: "apartment",
      max_guests: 2,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1,
      pets_allowed: false,
      price: "",
      cleaning: "",
      city: "",
      region: "",
      country: "India",
      lat: null,
      lng: null,
      photos: [],
      amenities: ["wifi", "kitchen"],
      categories: [],
    };
  }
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

const input =
  "w-full rounded-lg border border-[#b0b0b0] px-4 py-3 text-base outline-none focus:border-ink focus:ring-1 focus:ring-ink";

function Counter({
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
    <div className="flex items-center justify-between py-3">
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

const pill = (on: boolean) =>
  cn(
    "rounded-full border px-4 py-2 text-sm transition-colors",
    on ? "border-ink bg-wash font-semibold" : "border-line hover:border-ink",
  );

export function ListingEditor({
  listing,
  amenities,
  categories,
}: {
  listing?: Listing;
  amenities: Amenity[];
  categories: Category[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(() => initialForm(listing));
  const [newPhoto, setNewPhoto] = useState("");
  const [uploading, setUploading] = useState(0); // photos still uploading
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const toggle = (key: "amenities" | "categories", code: string) =>
    set(key, form[key].includes(code) ? form[key].filter((c) => c !== code) : [...form[key], code]);
  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 20 - form.photos.length);
    event.target.value = ""; // choosing the same file again should work
    setUploading((n) => n + files.length);
    await Promise.all(
      files.map(async (file) => {
        try {
          const url = await uploadPhoto(file);
          setForm((f) => ({
            ...f,
            photos: [...f.photos, { url, alt: f.title || "Listing photo" }],
          }));
        } catch (e) {
          toast(e instanceof Error ? e.message : "Upload failed. Please try again.");
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );
  }

  const movePhoto = (from: number, to: number) => {
    const photos = [...form.photos];
    const [moved] = photos.splice(from, 1);
    photos.splice(to, 0, moved);
    set("photos", photos);
  };

  async function save() {
    setError(null);
    if (form.photos.length === 0) return setError("Add at least one photo.");
    if (form.lat === null || form.lng === null) return setError("Pick the location on the map.");
    const price = Math.round(Number(form.price) * 100);
    if (!price) return setError("Set a nightly price.");

    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      place_type: form.place_type,
      property_type: form.property_type,
      max_guests: form.max_guests,
      bedrooms: form.bedrooms,
      beds: form.beds,
      bathrooms: form.bathrooms,
      pets_allowed: form.pets_allowed,
      price_per_night: price,
      cleaning_fee: Math.round(Number(form.cleaning || 0) * 100),
      city: form.city.trim(),
      region: form.region.trim(),
      country: form.country.trim(),
      lat: form.lat,
      lng: form.lng,
      photos: form.photos,
      amenities: form.amenities,
      categories: form.categories,
    };

    setSaving(true);
    const result = listing
      ? await api.PATCH("/api/v1/listings/{listing_id}", {
          params: { path: { listing_id: listing.id } },
          body,
        })
      : await api.POST("/api/v1/listings", { body });
    setSaving(false);
    if (!result.data) {
      setError(errorMessage(result.error));
      return;
    }
    toast(listing ? "Changes saved" : "Your listing is live");
    router.push("/hosting");
    router.refresh();
  }

  const groups = [...new Set(amenities.map((a) => a.group))];

  return (
    <div className="pb-28">
      <h1 className="mb-10 text-[32px] leading-9 font-semibold">
        {listing ? "Edit your listing" : "Set up your listing"}
      </h1>

      <Section title="Basics" hint="A short, clear title works best.">
        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-semibold">Title</span>
          <input
            className={input}
            value={form.title}
            maxLength={120}
            onChange={(e) => set("title", e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Description</span>
          <textarea
            className={cn(input, "min-h-40")}
            value={form.description}
            maxLength={5000}
            onChange={(e) => set("description", e.target.value)}
          />
        </label>
      </Section>

      <Section title="What type of place will guests have?">
        <div className="grid gap-3">
          {PLACE_TYPES.map((t) => (
            <button
              type="button"
              key={t.value}
              onClick={() => set("place_type", t.value)}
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
        <label className="mt-6 block">
          <span className="mb-2 block text-sm font-semibold">Property type</span>
          <select
            className={input}
            value={form.property_type}
            onChange={(e) => set("property_type", e.target.value)}
          >
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {propertyName(t)}
              </option>
            ))}
          </select>
        </label>
      </Section>

      <Section title="Rooms and guests">
        <div className="max-w-md divide-y divide-line-soft">
          <Counter
            label="Guests"
            value={form.max_guests}
            min={1}
            max={16}
            onChange={(n) => set("max_guests", n)}
          />
          <Counter
            label="Bedrooms"
            value={form.bedrooms}
            min={0}
            max={20}
            onChange={(n) => set("bedrooms", n)}
          />
          <Counter
            label="Beds"
            value={form.beds}
            min={1}
            max={30}
            onChange={(n) => set("beds", n)}
          />
          <Counter
            label="Bathrooms"
            value={form.bathrooms}
            min={0}
            max={20}
            onChange={(n) => set("bathrooms", n)}
          />
          <label className="flex items-center justify-between py-3 text-base">
            Pets allowed
            <input
              type="checkbox"
              className="size-5 accent-ink"
              checked={form.pets_allowed}
              onChange={(e) => set("pets_allowed", e.target.checked)}
            />
          </label>
        </div>
      </Section>

      <Section
        title="Location"
        hint="Guests see the area, not the exact address. Click the map to place your listing."
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          {(["city", "region", "country"] as const).map((key) => (
            <label key={key}>
              <span className="mb-2 block text-sm font-semibold capitalize">
                {key === "region" ? "State / region" : key}
              </span>
              <input
                className={input}
                value={form[key]}
                onChange={(e) => set(key, e.target.value)}
              />
            </label>
          ))}
        </div>
        <LocationPicker
          lat={form.lat}
          lng={form.lng}
          onPick={(lat, lng) => setForm((f) => ({ ...f, lat, lng }))}
        />
        <p className="mt-2 text-sm text-grey">
          {form.lat !== null ? `Pinned at ${form.lat}, ${form.lng}` : "No location pinned yet"}
        </p>
      </Section>

      <Section
        title="Photos"
        hint="Upload photos or add links. The first photo is the cover. You need at least one."
      >
        <div className="space-y-3">
          {form.photos.map((photo, i) => (
            <div
              key={`${photo.url}-${i}`}
              className="flex items-center gap-4 rounded-xl border border-line p-3"
            >
              <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-wash">
                <Image src={photo.url} alt="" fill sizes="96px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                {i === 0 ? <strong className="mr-2">Cover</strong> : null}
                {photo.url}
              </span>
              <button
                type="button"
                aria-label="Move up"
                disabled={i === 0}
                onClick={() => movePhoto(i, i - 1)}
                className="rounded-full p-2 hover:bg-wash disabled:opacity-30"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={i === form.photos.length - 1}
                onClick={() => movePhoto(i, i + 1)}
                className="rounded-full p-2 hover:bg-wash disabled:opacity-30"
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() =>
                  set(
                    "photos",
                    form.photos.filter((_, j) => j !== i),
                  )
                }
                className="rounded-full p-2 hover:bg-wash"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4">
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
            disabled={uploading > 0 || form.photos.length >= 20}
            onClick={() => fileInput.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-grey py-6 text-base font-semibold hover:bg-wash disabled:opacity-50"
          >
            <ImageUp className="size-5" />
            {uploading > 0
              ? `Uploading ${uploading} photo${uploading > 1 ? "s" : ""}…`
              : "Upload photos from your device"}
          </button>
        </div>
        <p className="mt-4 mb-2 text-sm text-grey">Or add a photo link</p>
        <div className="flex gap-3">
          <input
            className={input}
            placeholder="https://images.example.com/photo.jpg"
            value={newPhoto}
            onChange={(e) => setNewPhoto(e.target.value)}
          />
          <button
            type="button"
            disabled={!/^(https?:\/\/|\/)\S+$/.test(newPhoto.trim()) || form.photos.length >= 20}
            onClick={() => {
              set("photos", [
                ...form.photos,
                { url: newPhoto.trim(), alt: form.title || "Listing photo" },
              ]);
              setNewPhoto("");
            }}
            className="shrink-0 rounded-lg border border-ink px-5 text-base font-semibold hover:bg-wash disabled:opacity-40"
          >
            Add photo
          </button>
        </div>
      </Section>

      <Section title="Amenities">
        {groups.map((group) => (
          <div key={group} className="mb-6 last:mb-0">
            <p className="mb-3 text-base font-semibold">{group}</p>
            <div className="flex flex-wrap gap-3">
              {amenities
                .filter((a) => a.group === group)
                .map((a) => (
                  <button
                    type="button"
                    key={a.code}
                    onClick={() => toggle("amenities", a.code)}
                    aria-pressed={form.amenities.includes(a.code)}
                    className={pill(form.amenities.includes(a.code))}
                  >
                    {a.name}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </Section>

      <Section title="Categories" hint="Help guests find your place.">
        <div className="flex flex-wrap gap-3">
          {categories.map((c) => (
            <button
              type="button"
              key={c.code}
              onClick={() => toggle("categories", c.code)}
              aria-pressed={form.categories.includes(c.code)}
              className={pill(form.categories.includes(c.code))}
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
                  onChange={(e) => set(key, e.target.value.replace(/[^\d]/g, ""))}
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
            disabled={saving || uploading > 0}
            className="rounded-lg bg-ink px-8 py-3 text-base font-semibold text-white hover:bg-black disabled:opacity-50"
          >
            {saving ? "Saving…" : listing ? "Save" : "Publish listing"}
          </button>
        </div>
      </div>
    </div>
  );
}
