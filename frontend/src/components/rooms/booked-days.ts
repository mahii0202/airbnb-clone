import type { Matcher } from "react-day-picker";

import { addDays, fromISODate } from "@/lib/dates";

/**
 * Booked stays as calendar matchers. A stay [check_in, check_out) occupies the nights from
 * check_in to the day before check_out; the check_out day itself is free for a new arrival.
 */
export function bookedMatchers(booked: { check_in: string; check_out: string }[]): Matcher[] {
  return booked.map((b) => ({
    from: fromISODate(b.check_in)!,
    to: addDays(fromISODate(b.check_out)!, -1),
  }));
}
