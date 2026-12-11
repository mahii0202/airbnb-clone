// Dates travel as "YYYY-MM-DD" strings (the API's format). These helpers convert using the
// visitor's local calendar, never UTC, so a date never shifts by a day.

export function toISODate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromISODate(value: string | null | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function nightsBetween(checkIn: string, checkOut: string) {
  const a = fromISODate(checkIn);
  const b = fromISODate(checkOut);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** "14–19 Dec", or "28 Dec – 2 Jan" across months, like Airbnb's cards. */
export function formatRange(checkIn: string, checkOut: string) {
  const a = fromISODate(checkIn);
  const b = fromISODate(checkOut);
  if (!a || !b) return "";
  const month = (d: Date) => d.toLocaleString("en-IN", { month: "short" });
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${month(b)}`;
  return `${a.getDate()} ${month(a)} – ${b.getDate()} ${month(b)}`;
}

export function formatShort(value: string) {
  const d = fromISODate(value);
  return d ? d.toLocaleString("en-IN", { day: "numeric", month: "short" }) : "";
}

/** The coming Friday → Sunday (two nights), used for "this weekend" rows. */
export function nextWeekend(today = new Date()) {
  const friday = addDays(today, (5 - today.getDay() + 7) % 7 || 7);
  return { check_in: toISODate(friday), check_out: toISODate(addDays(friday, 2)) };
}

/** Today's date (YYYY-MM-DD) as the API server sees it: its clock runs in UTC. */
export function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}
