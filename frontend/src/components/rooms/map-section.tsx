"use client";

import dynamic from "next/dynamic";

// Leaflet touches `window` when it loads, so the map is only rendered in the browser.
const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <div className="h-[480px] w-full animate-pulse rounded-xl bg-wash" />,
});

export function MapSection({ lat, lng }: { lat: number; lng: number }) {
  return <LocationMap lat={lat} lng={lng} />;
}
