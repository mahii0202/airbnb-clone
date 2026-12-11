"use client";

import { DynamicIcon, type IconName } from "lucide-react/dynamic";

/** Amenities store a lucide icon name (e.g. "wifi"), so the backend decides the icon. */
export function AmenityIcon({ name, className }: { name: string; className?: string }) {
  return (
    <DynamicIcon
      name={name as IconName}
      className={className ?? "size-6"}
      strokeWidth={1.5}
      fallback={() => <span className={className ?? "size-6"} />}
    />
  );
}
