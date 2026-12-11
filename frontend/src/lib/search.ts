// All search and filter state lives in the URL, so results can be shared and the back button
// works. These helpers read and write that state.

export type SearchState = {
  location?: string;
  check_in?: string;
  check_out?: string;
  adults: number;
  children: number;
  infants: number;
  pets: number;
  place_type?: string;
  min_price?: number; // rupees in the URL; converted to paise for the API
  max_price?: number;
  bedrooms?: number;
  amenities: string[];
  property_type: string[];
  page: number;
};

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const many = (v: string | string[] | undefined) => (v === undefined ? [] : [v].flat());
const num = (v: string | string[] | undefined, fallback?: number) => {
  const n = Number(one(v));
  return Number.isFinite(n) && one(v) !== undefined ? n : fallback;
};

export function parseSearch(params: Params): SearchState {
  return {
    location: one(params.location),
    check_in: one(params.check_in),
    check_out: one(params.check_out),
    adults: num(params.adults, 0)!,
    children: num(params.children, 0)!,
    infants: num(params.infants, 0)!,
    pets: num(params.pets, 0)!,
    place_type: one(params.place_type),
    min_price: num(params.min_price),
    max_price: num(params.max_price),
    bedrooms: num(params.bedrooms),
    amenities: many(params.amenities),
    property_type: many(params.property_type),
    page: Math.max(1, num(params.page, 1)!),
  };
}

/** True when the visitor searched or filtered, i.e. the page should show results. */
export function isSearching(s: SearchState) {
  return Boolean(
    s.location ||
    s.check_in ||
    s.adults ||
    s.place_type ||
    s.min_price ||
    s.max_price ||
    s.bedrooms ||
    s.amenities.length ||
    s.property_type.length,
  );
}

export function toQuery(s: Partial<SearchState>) {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(s)) {
    if (Array.isArray(value)) value.forEach((v) => q.append(key, String(v)));
    else if (value !== undefined && value !== "" && value !== 0 && !(key === "page" && value === 1))
      q.set(key, String(value));
  }
  return q.toString();
}

/** Query for the backend's GET /listings (prices in paise). */
export function apiQuery(s: SearchState, pageSize = 20) {
  return {
    location: s.location,
    check_in: s.check_in && s.check_out ? s.check_in : undefined,
    check_out: s.check_in && s.check_out ? s.check_out : undefined,
    adults: Math.max(s.adults, 1),
    children: s.children,
    pets: s.pets,
    place_type: s.place_type as "entire_home" | "private_room" | "shared_room" | undefined,
    min_price: s.min_price ? s.min_price * 100 : undefined,
    max_price: s.max_price ? s.max_price * 100 : undefined,
    bedrooms: s.bedrooms,
    amenities: s.amenities.length ? s.amenities : undefined,
    property_type: s.property_type.length ? s.property_type : undefined,
    page: s.page,
    page_size: pageSize,
  };
}

/** Just the stay part (dates and guests), passed on to listing pages. */
export function stayQuery(s: Partial<SearchState>) {
  return toQuery({
    check_in: s.check_in,
    check_out: s.check_out,
    adults: s.adults,
    children: s.children,
    infants: s.infants,
    pets: s.pets,
  });
}

export function guestLabel(s: Pick<SearchState, "adults" | "children" | "infants" | "pets">) {
  const guests = s.adults + s.children;
  if (!guests) return "";
  const parts = [`${guests} guest${guests > 1 ? "s" : ""}`];
  if (s.infants) parts.push(`${s.infants} infant${s.infants > 1 ? "s" : ""}`);
  if (s.pets) parts.push(`${s.pets} pet${s.pets > 1 ? "s" : ""}`);
  return parts.join(", ");
}
