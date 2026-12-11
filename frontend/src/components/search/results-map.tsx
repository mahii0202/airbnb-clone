"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import Link from "next/link";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

import { useApp } from "@/components/providers";
import type { Schemas } from "@/lib/api/client";
import { formatRating, placeHeading } from "@/lib/labels";
import { formatMoney } from "@/lib/money";

type Listing = Schemas["ListingCard"];

const escape = (text: string) => text.replace(/[<>&"]/g, "");

/** Airbnb's price tag: a white pill with the price, black while its card is hovered. */
function priceIcon(label: string, active: boolean) {
  const colours = active ? "background:#222;color:#fff" : "background:#fff;color:#222";
  return L.divIcon({
    className: "",
    html: `<span style="display:inline-block;transform:translate(-50%,-50%)${active ? " scale(1.08)" : ""};white-space:nowrap;${colours};border-radius:9999px;padding:5px 10px;font:700 14px var(--font-app),sans-serif;box-shadow:0 0 0 1px rgb(0 0 0/.08),0 2px 6px rgb(0 0 0/.2);cursor:pointer">${escape(label)}</span>`,
  });
}

/** Map beside the search results: one price tag per listing on the current page. */
export default function ResultsMap({
  listings,
  stay,
  activeId,
}: {
  listings: Listing[];
  stay: string;
  activeId: number | null;
}) {
  const { currency } = useApp();
  const bounds = L.latLngBounds(listings.map((l) => [l.lat, l.lng] as [number, number]));
  const price = (l: Listing) => formatMoney(l.stay_total ?? l.price_per_night, currency);

  return (
    <MapContainer
      bounds={bounds.pad(0.15)}
      maxZoom={14}
      scrollWheelZoom
      className="z-0 h-full w-full rounded-2xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {listings.map((l) => (
        <Marker
          key={l.id}
          position={[l.lat, l.lng]}
          icon={priceIcon(price(l), l.id === activeId)}
          zIndexOffset={l.id === activeId ? 1000 : 0}
        >
          <Popup closeButton={false} className="results-map-popup" minWidth={240} maxWidth={240}>
            <Link href={`/rooms/${l.id}${stay ? `?${stay}` : ""}`} className="block text-ink">
              {l.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- Leaflet popups render outside Next's tree
                <img
                  src={l.photos[0].url}
                  alt={l.photos[0].alt ?? l.title}
                  className="h-40 w-full rounded-t-xl object-cover"
                />
              ) : null}
              <span className="block p-3 text-sm">
                <span className="flex justify-between gap-2 font-semibold">
                  <span className="truncate">{placeHeading(l)}</span>
                  {l.rating != null ? <span>★ {formatRating(l.rating)}</span> : null}
                </span>
                <span className="block truncate text-grey">{l.title}</span>
                <span className="mt-1 block">
                  <span className="font-semibold">{price(l)}</span>{" "}
                  {l.stay_nights ? `for ${l.stay_nights} nights` : "night"}
                </span>
              </span>
            </Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
