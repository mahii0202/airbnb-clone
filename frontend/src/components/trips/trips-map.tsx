"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";

type Pin = { id: number; lat: number; lng: number; label: string };

function pinIcon(label: string) {
  // A small white pill with the city name, drawn with HTML (no image files needed).
  return L.divIcon({
    className: "",
    html: `<span style="display:inline-block;transform:translate(-50%,-50%);white-space:nowrap;background:#fff;border-radius:9999px;padding:4px 10px;font:600 14px var(--font-app),sans-serif;color:#222;box-shadow:0 2px 6px rgb(0 0 0/.25)">${label.replace(/[<>&"]/g, "")}</span>`,
  });
}

/** Map of trip locations, zoomed to fit them all. */
export default function TripsMap({ pins }: { pins: Pin[] }) {
  const bounds = L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number]));
  return (
    <MapContainer
      bounds={bounds.pad(0.3)}
      maxZoom={12}
      scrollWheelZoom={false}
      className="z-0 h-full min-h-[480px] w-full rounded-2xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pins.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={pinIcon(p.label)} />
      ))}
    </MapContainer>
  );
}
