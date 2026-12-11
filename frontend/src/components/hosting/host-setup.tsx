"use client";

import {
  Building,
  Building2,
  Castle,
  DoorOpen,
  Home,
  Hotel,
  House,
  Landmark,
  Lock,
  MapPin,
  Navigation,
  Search,
  Ship,
  Tent,
  TreePalm,
  TreePine,
  Tractor,
  Users,
  type LucideIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/layout/logo";
import { Modal } from "@/components/modal";
import { useApp } from "@/components/providers";
import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { propertyName, PROPERTY_TYPES } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import {
  AddressFields,
  AmenityPicker,
  Counter,
  EMPTY_FORM,
  PLACE_TYPES,
  POSTAL_CODE,
  PhotoManager,
  inputClass,
  toListingBody,
  type ListingForm,
} from "./listing-fields";

type Amenity = Schemas["AmenityOut"];
type Destination = Schemas["DestinationOut"];

const LocationPicker = dynamic(() => import("./location-picker"), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse rounded-2xl bg-wash" />,
});

const DRAFT_KEY = "host-setup-draft";
const MIN_PHOTOS = 3;
const TITLE_MAX = 60;
const SERVICE_FEE = 0.12; // guests pay 12% of the nightly subtotal on top (see README)

const TYPE_ICONS: Record<string, LucideIcon> = {
  apartment: Building2,
  house: House,
  villa: TreePalm,
  cottage: Home,
  cabin: TreePine,
  bungalow: Landmark,
  guesthouse: Hotel,
  haveli: Castle,
  loft: Building,
  farmhouse: Tractor,
  houseboat: Ship,
  tent: Tent,
};
const PLACE_ICONS: Record<string, LucideIcon> = {
  entire_home: House,
  private_room: DoorOpen,
  shared_room: Users,
};

type Step =
  | "start"
  | "step1"
  | "address"
  | "pin"
  | "type"
  | "privacy"
  | "basics"
  | "step2"
  | "amenities"
  | "photos"
  | "title"
  | "description"
  | "step3"
  | "price"
  | "review";

// Airbnb's three stages: tell us about your place, make it stand out, finish up.
const STAGES: Step[][] = [
  ["start", "step1", "address", "pin", "type", "privacy", "basics"],
  ["step2", "amenities", "photos", "title", "description"],
  ["step3", "price", "review"],
];
const STEPS = STAGES.flat();

// Photos from the seed set (Unsplash), shown on the start page and the stage intros.
const unsplash = (id: string) =>
  `https://images.unsplash.com/${id}?ixlib=rb-4.1.0&w=1080&q=75&fit=crop&auto=format`;
const START_PHOTO = unsplash("photo-1570129477492-45c003edd2be");
const INTROS: Record<
  "step1" | "step2" | "step3",
  { n: number; title: string; text: string; photo: string }
> = {
  step1: {
    n: 1,
    title: "Tell us about your place",
    text: "In this step, we'll ask you which type of property you have and if guests will book the entire place or just a room. Then let us know the location and how many guests can stay.",
    photo: unsplash("photo-1705321963943-de94bb3f0dd3"),
  },
  step2: {
    n: 2,
    title: "Make your place stand out",
    text: "In this step, you'll add some of the amenities your place offers, plus 3 or more photos. Then you'll create a title and description.",
    photo: unsplash("photo-1566665797739-1674de7a421a"),
  },
  step3: {
    n: 3,
    title: "Finish up and publish",
    text: "Finally, you'll set your nightly price. Answer a few quick questions and publish when you're ready.",
    photo: unsplash("photo-1618221118493-9cfa1a1c00da"),
  },
};

type Draft = { step: Step; form: ListingForm };

function loadDraft(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    if (saved && STEPS.includes(saved.step))
      return { ...saved, form: { ...EMPTY_FORM, ...saved.form } };
  } catch {
    // A broken draft just starts over.
  }
  return { step: "start", form: EMPTY_FORM };
}

/** Why Next is disabled on a step, or null when the step is complete. */
function missing(step: Step, f: ListingForm): string | null {
  switch (step) {
    case "start":
      return f.street_address.trim().length < 3 ? "Enter your address to begin." : null;
    case "address":
      if (f.street_address.trim().length < 3) return "Enter the street address.";
      if (!f.city.trim() || !f.region.trim() || !f.country.trim())
        return "Fill in the city, state and country.";
      return POSTAL_CODE.test(f.postal_code.trim()) ? null : "Enter a valid PIN or postal code.";
    case "pin":
      return f.lat === null ? "Click the map where your place is." : null;
    case "type":
      return f.property_type ? null : "Pick the type of place.";
    case "photos":
      return f.photos.length < MIN_PHOTOS ? `Add at least ${MIN_PHOTOS} photos.` : null;
    case "title":
      return f.title.trim().length < 5 ? "Titles need at least 5 characters." : null;
    case "description":
      return f.description.trim().length < 20 ? "Write at least 20 characters." : null;
    case "price":
      return Number(f.price) >= 1 ? null : "Set a nightly price.";
    default:
      return null;
  }
}

function Heading({ title, text }: { title: string; text?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-[28px] leading-8 font-semibold md:text-[32px] md:leading-9">{title}</h1>
      {text ? <p className="mt-2 text-lg text-grey">{text}</p> : null}
    </div>
  );
}

function Choice({
  selected,
  onClick,
  icon: Icon,
  label,
  hint,
  wide,
}: {
  selected: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
  hint?: string;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "rounded-xl border text-left transition-colors",
        wide ? "flex items-center justify-between gap-6 p-6" : "flex flex-col gap-3 p-4",
        selected ? "border-ink bg-wash ring-1 ring-ink" : "border-line hover:border-ink",
      )}
    >
      {wide ? null : <Icon className="size-8" strokeWidth={1.5} />}
      <span>
        <span className="block text-base font-semibold">{label}</span>
        {hint ? <span className="mt-1 block text-sm text-grey">{hint}</span> : null}
      </span>
      {wide ? <Icon className="size-8 shrink-0" strokeWidth={1.5} /> : null}
    </button>
  );
}

/** Step-by-step listing setup, like Airbnb's "become a host" flow. Publishing the first
 * listing is what makes someone a host. The draft is kept in this browser until then. */
export default function HostSetup({
  amenities,
  destinations,
}: {
  amenities: Amenity[];
  destinations: Destination[];
}) {
  const router = useRouter();
  const { user, refreshUser } = useApp();
  // Rendered only in the browser (see the page), so the saved draft can be read right away.
  const [{ step, form }, setDraft] = useState<Draft>(loadDraft);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<number | null>(null);
  const [addressOpen, setAddressOpen] = useState(false);

  function useMyLocation() {
    if (!navigator.geolocation) {
      toast("Your browser can't share its location");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const lat = Number(coords.latitude.toFixed(5));
        const lng = Number(coords.longitude.toFixed(5));
        set({ lat, lng });
        toast("Location found. Confirm your address on the next steps.");
        setAddressOpen(false);
        go("step1");
      },
      () => toast("Couldn't get your location. Type your address instead."),
    );
  }

  useEffect(() => {
    if (published === null) localStorage.setItem(DRAFT_KEY, JSON.stringify({ step, form }));
  }, [step, form, published]);

  const set = (patch: Partial<ListingForm>) =>
    setDraft((d) => ({ ...d, form: { ...d.form, ...patch } }));
  const go = (next: Step) => {
    setError(null);
    setDraft((d) => ({ ...d, step: next }));
    window.scrollTo(0, 0);
  };

  const index = STEPS.indexOf(step);
  const blocked = missing(step, form);
  // Start the map at the city the host typed, if we know it.
  const start = useMemo(() => {
    const city = form.city.trim().toLowerCase();
    const match = destinations.find((d) => d.city.toLowerCase() === city);
    return match ? { lat: match.lat, lng: match.lng } : null;
  }, [destinations, form.city]);

  const nightly = Math.round(Number(form.price || 0) * 100);
  const guestPrice = nightly + Math.round(nightly * SERVICE_FEE);

  async function publish() {
    setPublishing(true);
    setError(null);
    const { data, error: apiError } = await api.POST("/api/v1/listings", {
      body: toListingBody(form),
    });
    setPublishing(false);
    if (!data) {
      setError(errorMessage(apiError));
      return;
    }
    localStorage.removeItem(DRAFT_KEY);
    setPublished(data.id);
    await refreshUser(); // now a host: the header offers "Switch to hosting"
  }

  if (published !== null) {
    return (
      <Shell>
        <div className="mx-auto max-w-xl py-16 text-center">
          <p className="text-5xl">🎉</p>
          <h1 className="mt-6 text-[32px] leading-9 font-semibold">
            Congratulations, {user?.name.split(" ")[0]}!
          </h1>
          <p className="mt-3 text-lg text-grey">
            Your listing is live. Guests can find it in search and book it right away.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={`/rooms/${published}`}
              className="rounded-lg border border-ink px-6 py-3 text-base font-semibold hover:bg-wash"
            >
              View listing
            </Link>
            <button
              onClick={() => {
                router.push("/hosting");
                router.refresh();
              }}
              className="rounded-lg bg-ink px-6 py-3 text-base font-semibold text-white hover:bg-black"
            >
              Go to your hosting dashboard
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  let body: ReactNode;
  switch (step) {
    case "start":
      body = (
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div className="text-center md:text-left">
            <h1 className="text-[40px] leading-[1.05] font-bold tracking-tight md:text-[56px]">
              Set up your listing
            </h1>
            <p className="mt-6 text-lg text-grey">
              It&apos;s easy to create a great listing. Let&apos;s start with your address.
            </p>
            <button
              type="button"
              onClick={() => setAddressOpen(true)}
              className="mt-10 flex w-full items-center gap-3 rounded-full border border-[#b0b0b0] px-6 py-4 text-left hover:border-ink"
            >
              <Search className="size-5 shrink-0" />
              <span className={cn("truncate text-base", !form.street_address && "text-grey")}>
                {form.street_address || "Enter your address"}
              </span>
            </button>
            <Modal
              open={addressOpen}
              onOpenChange={setAddressOpen}
              title="Enter your address"
              className="max-w-[720px]"
            >
              <label className="flex items-center gap-3 border-b border-line-soft pb-4">
                <Search className="size-5 shrink-0" />
                <span className="sr-only">Street address</span>
                <input
                  autoFocus
                  autoComplete="street-address"
                  value={form.street_address}
                  maxLength={200}
                  onChange={(e) => set({ street_address: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !blocked) {
                      setAddressOpen(false);
                      go("step1");
                    }
                  }}
                  placeholder="Enter your address"
                  className="w-full bg-transparent text-base outline-none"
                />
              </label>
              <button
                type="button"
                onClick={useMyLocation}
                className="flex w-full items-center gap-4 border-b border-line-soft py-4 text-left text-base font-semibold"
              >
                <span className="flex size-12 items-center justify-center rounded-xl bg-wash">
                  <Navigation className="size-5" />
                </span>
                Use my current location
              </button>
              {form.street_address.trim().length >= 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    setAddressOpen(false);
                    go("step1");
                  }}
                  className="mt-6 w-full rounded-lg bg-ink py-3 text-base font-semibold text-white hover:bg-black"
                >
                  Continue with &ldquo;{form.street_address}&rdquo;
                </button>
              ) : null}
            </Modal>
          </div>
          <div className="relative hidden aspect-square overflow-hidden rounded-[48px] md:block">
            <Image
              src={START_PHOTO}
              alt="A house with a garden"
              fill
              sizes="50vw"
              className="object-cover"
              priority
            />
          </div>
        </div>
      );
      break;
    case "step1":
    case "step2":
    case "step3": {
      const intro = INTROS[step];
      body = (
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <p className="text-lg font-semibold">Step {intro.n}</p>
            <h1 className="mt-4 text-[40px] leading-[1.1] font-semibold tracking-tight md:text-[48px]">
              {intro.title}
            </h1>
            <p className="mt-6 text-lg">{intro.text}</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src={intro.photo} alt="" fill sizes="50vw" className="object-cover" />
          </div>
        </div>
      );
      break;
    }
    case "address":
      body = (
        <>
          <Heading
            title="Confirm your address"
            text="Your address is only shared with guests after they've made a reservation."
          />
          <AddressFields form={form} onChange={set} />
        </>
      );
      break;
    case "pin":
      body = (
        <>
          <Heading
            title="Is the pin in the right spot?"
            text="Click the map where your place is. Guests see an approximate area, not the exact spot."
          />
          <p className="mb-4 flex items-center gap-2 text-base">
            <MapPin className="size-5" />
            {[form.street_address, form.city, form.region].filter(Boolean).join(", ")}
          </p>
          <LocationPicker
            lat={form.lat}
            lng={form.lng}
            start={start}
            onPick={(lat, lng) => set({ lat, lng })}
          />
        </>
      );
      break;
    case "type":
      body = (
        <>
          <Heading title="Which of these best describes your place?" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PROPERTY_TYPES.map((t) => (
              <Choice
                key={t}
                selected={form.property_type === t}
                onClick={() => set({ property_type: t })}
                icon={TYPE_ICONS[t] ?? House}
                label={propertyName(t)}
              />
            ))}
          </div>
        </>
      );
      break;
    case "privacy":
      body = (
        <>
          <Heading title="What type of place will guests have?" />
          <div className="grid gap-3">
            {PLACE_TYPES.map((t) => (
              <Choice
                key={t.value}
                wide
                selected={form.place_type === t.value}
                onClick={() => set({ place_type: t.value })}
                icon={PLACE_ICONS[t.value]}
                label={t.label}
                hint={t.hint}
              />
            ))}
          </div>
        </>
      );
      break;
    case "basics":
      body = (
        <>
          <Heading
            title="Share some basics about your place"
            text="You'll add more details later, like bed types."
          />
          <div className="divide-y divide-line-soft">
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
        </>
      );
      break;
    case "amenities":
      body = (
        <>
          <Heading
            title="Tell guests what your place has to offer"
            text="You can add more amenities after you publish your listing."
          />
          <AmenityPicker
            amenities={amenities}
            selected={form.amenities}
            onToggle={(code) =>
              set({
                amenities: form.amenities.includes(code)
                  ? form.amenities.filter((c) => c !== code)
                  : [...form.amenities, code],
              })
            }
          />
        </>
      );
      break;
    case "photos":
      body = (
        <>
          <Heading
            title={`Add some photos of your ${propertyName(form.property_type || "place").toLowerCase()}`}
            text={`You'll need ${MIN_PHOTOS} photos to get started. The first one is your cover photo.`}
          />
          <PhotoManager
            photos={form.photos}
            altText={form.title || `${propertyName(form.property_type || "home")} in ${form.city}`}
            onChange={(update) =>
              setDraft((d) => ({ ...d, form: { ...d.form, photos: update(d.form.photos) } }))
            }
            onUploadingChange={setUploading}
          />
        </>
      );
      break;
    case "title":
      body = (
        <>
          <Heading
            title={`Now, let's give your ${propertyName(form.property_type || "place").toLowerCase()} a title`}
            text="Short titles work best. Have fun with it; you can always change it later."
          />
          <textarea
            autoFocus
            className={cn(inputClass, "min-h-36 text-2xl")}
            value={form.title}
            maxLength={TITLE_MAX}
            onChange={(e) => set({ title: e.target.value })}
          />
          <p className="mt-2 text-sm text-grey">
            {form.title.length}/{TITLE_MAX}
          </p>
        </>
      );
      break;
    case "description":
      body = (
        <>
          <Heading title="Create your description" text="Share what makes your place special." />
          <textarea
            autoFocus
            className={cn(inputClass, "min-h-56 text-lg")}
            value={form.description}
            maxLength={5000}
            placeholder="You'll have a great time at this comfortable place to stay."
            onChange={(e) => set({ description: e.target.value })}
          />
          <p className="mt-2 text-sm text-grey">{form.description.length}/5000</p>
        </>
      );
      break;
    case "price":
      body = (
        <>
          <Heading title="Now, set your price" text="You can change it anytime." />
          <label className="flex items-center justify-center text-[64px] leading-none font-bold md:text-[80px]">
            ₹
            <input
              autoFocus
              inputMode="numeric"
              aria-label="Nightly price in rupees"
              value={form.price}
              placeholder="0"
              onChange={(e) => set({ price: e.target.value.replace(/[^\d]/g, "").slice(0, 7) })}
              className="w-[6ch] bg-transparent outline-none"
            />
          </label>
          <p className="mt-2 text-center text-base text-grey">per night</p>
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-line p-6 text-base">
            <p className="flex justify-between">
              <span>Base price</span>
              <span>{formatMoney(nightly)}</span>
            </p>
            <p className="mt-2 flex justify-between">
              <span>Guest service fee (12%)</span>
              <span>{formatMoney(guestPrice - nightly)}</span>
            </p>
            <p className="mt-4 flex justify-between border-t border-line pt-4 font-semibold">
              <span>Guest price before taxes</span>
              <span>{formatMoney(guestPrice)}</span>
            </p>
            <p className="mt-4 flex justify-between text-grey">
              <span>You earn</span>
              <span>{formatMoney(nightly)}</span>
            </p>
          </div>
          <label className="mx-auto mt-6 block max-w-md">
            <span className="mb-2 block text-sm font-semibold">
              Cleaning fee per stay (optional)
            </span>
            <span className="flex items-center rounded-lg border border-[#b0b0b0] px-4 focus-within:border-ink">
              ₹
              <input
                inputMode="numeric"
                className="w-full bg-transparent py-3 pl-1 text-base outline-none"
                value={form.cleaning}
                onChange={(e) =>
                  set({ cleaning: e.target.value.replace(/[^\d]/g, "").slice(0, 6) })
                }
              />
            </span>
          </label>
        </>
      );
      break;
    case "review":
      body = (
        <>
          <Heading
            title="Review your listing"
            text="Here's what guests will see. Make sure everything looks good."
          />
          <div className="grid gap-10 md:grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)]">
            <div className="rounded-2xl p-4 shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-wash">
                {form.photos[0] ? (
                  <Image
                    src={form.photos[0].url}
                    alt=""
                    fill
                    sizes="400px"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <p className="mt-4 text-base font-semibold">{form.title}</p>
              <p className="text-base">
                <strong>{formatMoney(nightly)}</strong> night
              </p>
            </div>
            <div className="space-y-6 text-base">
              <p className="text-[22px] font-semibold">What&apos;s next?</p>
              {[
                [
                  Lock,
                  "Your address stays private",
                  `${form.street_address}, ${form.city} ${form.postal_code} is shared only with guests who book.`,
                ],
                [
                  Home,
                  "Your listing goes live straight away",
                  "Guests can search for it and book the dates that are free.",
                ],
                [
                  Building2,
                  "Manage it from your dashboard",
                  "Edit details, photos and prices, and see reservations, any time.",
                ],
              ].map(([Icon, title, text]) => {
                const I = Icon as LucideIcon;
                return (
                  <div key={title as string} className="flex gap-4">
                    <I className="mt-1 size-7 shrink-0" strokeWidth={1.5} />
                    <span>
                      <span className="block font-semibold">{title as string}</span>
                      <span className="text-grey">{text as string}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      );
      break;
  }

  const isLast = step === "review";
  const next = () => (isLast ? publish() : go(STEPS[index + 1]));

  return (
    <Shell>
      <div
        className={cn(
          "mx-auto w-full pt-6 pb-40",
          step === "start" || step in INTROS ? "max-w-[1120px]" : "max-w-[640px]",
        )}
      >
        {body}
      </div>
      <footer className="fixed inset-x-0 bottom-0 z-30 bg-white">
        <div className="flex gap-2" aria-hidden>
          {STAGES.map((stage, i) => {
            const done = stage.filter((s) => STEPS.indexOf(s) < index).length;
            const share = stage.includes(step) ? (done + 1) / stage.length : done / stage.length;
            return (
              <div key={i} className="h-1.5 flex-1 bg-line-soft">
                <div
                  className="h-full bg-ink transition-all"
                  style={{ width: `${share * 100}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-4 px-6 py-4 md:px-12">
          {index > 0 ? (
            <button
              onClick={() => go(STEPS[index - 1])}
              className="text-base font-semibold underline"
            >
              Back
            </button>
          ) : (
            <span />
          )}
          {error || (blocked && step !== "start") ? (
            <p
              role={error ? "alert" : undefined}
              className={cn("flex-1 text-center text-sm", error ? "text-destructive" : "text-grey")}
            >
              {error ?? blocked}
            </p>
          ) : null}
          <button
            onClick={next}
            disabled={Boolean(blocked) || uploading || publishing}
            className={cn(
              "rounded-lg px-8 py-3.5 text-base font-semibold text-white disabled:opacity-40",
              isLast ? "btn-brand" : "bg-ink hover:bg-black",
            )}
          >
            {isLast
              ? publishing
                ? "Publishing…"
                : "Publish listing"
              : step === "start"
                ? "Get started"
                : "Next"}
          </button>
        </div>
      </footer>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex h-20 items-center justify-between px-6 md:px-12">
        <Logo />
        <Link
          href="/"
          className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink"
        >
          Save &amp; exit
        </Link>
      </header>
      <main className="flex-1 px-6 md:px-12">{children}</main>
    </>
  );
}
