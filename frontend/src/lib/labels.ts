/** Every property type a listing can have, in the order hosts and filters show them. */
export const PROPERTY_TYPES = [
  "house",
  "apartment",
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
] as const;

const PROPERTY_NAMES: Record<string, string> = {
  apartment: "Flat",
  flat: "Flat",
  house: "Home",
  home: "Home",
  villa: "Villa",
  cottage: "Cottage",
  cabin: "Cabin",
  bungalow: "Bungalow",
  haveli: "Haveli",
  houseboat: "Houseboat",
  treehouse: "Treehouse",
  farmhouse: "Farm stay",
  loft: "Loft",
  guesthouse: "Guest house",
  tent: "Tent",
};

export function propertyName(type: string) {
  return PROPERTY_NAMES[type] ?? type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, " ");
}

/** "Villa in Candolim", or "Room in Leh" for private and shared rooms. */
export function placeHeading(l: { place_type: string; property_type: string; city: string }) {
  const kind = l.place_type === "entire_home" ? propertyName(l.property_type) : "Room";
  return `${kind} in ${l.city}`;
}

/** "Entire villa in Goa, India" for the detail page. */
export function placeSubtitle(l: {
  place_type: string;
  property_type: string;
  city: string;
  country: string;
}) {
  const what =
    l.place_type === "entire_home"
      ? `Entire ${propertyName(l.property_type).toLowerCase()}`
      : l.place_type === "private_room"
        ? `Room in ${propertyName(l.property_type).toLowerCase()}`
        : "Shared room";
  return `${what} in ${l.city}, ${l.country}`;
}

export const plural = (n: number, word: string, many = `${word}s`) =>
  `${n} ${n === 1 ? word : many}`;

export function roomsLine(l: { bedrooms: number; beds: number; bathrooms: number }) {
  return [plural(l.bedrooms, "bedroom"), plural(l.beds, "bed"), plural(l.bathrooms, "bathroom")]
    .filter((x) => !x.startsWith("0 "))
    .join(" · ");
}

export function formatRating(r: number) {
  return r.toFixed(2).replace(/0$/, "").replace(/\.0$/, ".0");
}
