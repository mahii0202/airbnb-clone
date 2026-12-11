"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { api, errorMessage, type Schemas } from "@/lib/api/client";
import { parseSearch, stayQuery, type SearchState } from "@/lib/search";

/**
 * Dates and guests for the listing page live in the URL, so the calendar, the booking card
 * and the mobile bar all agree, and the link can be shared.
 */
export function useStay() {
  const router = useRouter();
  const pathname = usePathname();
  const stay = parseSearch(Object.fromEntries(useSearchParams().entries()));

  const setStay = useCallback(
    (patch: Partial<SearchState>) => {
      const query = stayQuery({ ...stay, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname, stay],
  );

  return { stay, setStay, adults: Math.max(stay.adults, 1) };
}

/** Fetches the price quote whenever the dates or guests change. */
export function useQuote(listingId: number, stay: SearchState) {
  const { check_in, check_out, children } = stay;
  const adults = Math.max(stay.adults, 1);
  // Each result remembers which request it answers, so a stale answer is never shown.
  const key = check_in && check_out ? `${check_in}|${check_out}|${adults}|${children}` : null;
  const [result, setResult] = useState<{
    key: string;
    quote: Schemas["QuoteOut"] | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!key || !check_in || !check_out) return;
    let cancelled = false;
    api
      .GET("/api/v1/listings/{listing_id}/quote", {
        params: {
          path: { listing_id: listingId },
          query: { check_in, check_out, adults, children },
        },
      })
      .then(({ data, error }) => {
        if (!cancelled)
          setResult({ key, quote: data ?? null, error: data ? null : errorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, listingId, check_in, check_out, adults, children]);

  return result && result.key === key
    ? { quote: result.quote, error: result.error }
    : { quote: null, error: null };
}
