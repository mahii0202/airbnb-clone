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
}: {
  lat: number | null;
  lng: number | null;
  onPick: (lat: number, lng: number) => void;
}) {
  const hasPoint = lat !== null && lng !== null;
  return (
    <MapContainer
      center={hasPoint ? [lat, lng] : [22.5, 79]}
      zoom={hasPoint ? 11 : 4}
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
