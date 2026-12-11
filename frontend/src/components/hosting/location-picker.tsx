"use client";

import "leaflet/dist/leaflet.css";

import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";

function ClickToSet({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))),
  });
  return null;
}

/** Click the map to set the listing's coordinates. */
export default function LocationPicker({
  lat,
  lng,
  onPick,
  start,
}: {
  lat: number | null;
  lng: number | null;
  onPick: (lat: number, lng: number) => void;
  /** Where to open the map when nothing is pinned yet (e.g. the city the host typed). */
  start?: { lat: number; lng: number } | null;
}) {
  const hasPoint = lat !== null && lng !== null;
  const center: [number, number] = hasPoint
    ? [lat, lng]
    : start
      ? [start.lat, start.lng]
      : [22.5, 79];
  return (
    <MapContainer
      center={center}
      zoom={hasPoint ? 15 : start ? 13 : 4}
      scrollWheelZoom={false}
      className="z-0 h-[360px] w-full cursor-crosshair rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickToSet onPick={onPick} />
      {hasPoint ? (
        <CircleMarker
          center={[lat, lng]}
          radius={9}
          pathOptions={{ color: "#fff", weight: 3, fillColor: "#ff385c", fillOpacity: 1 }}
        />
      ) : null}
    </MapContainer>
  );
}
