"use client";

import "leaflet/dist/leaflet.css";

import { Circle, MapContainer, TileLayer } from "react-leaflet";

/** OpenStreetMap with a circle around the approximate location (exact address is private). */
export default function LocationMap({ lat, lng }: { lat: number; lng: number }) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={13}
      scrollWheelZoom={false}
      className="z-0 h-[480px] w-full rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Circle
        center={[lat, lng]}
        radius={600}
        pathOptions={{ color: "#ff385c", fillColor: "#ff385c", fillOpacity: 0.2, weight: 2 }}
      />
    </MapContainer>
  );
}
