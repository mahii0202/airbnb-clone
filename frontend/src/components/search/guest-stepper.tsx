"use client";

import { Minus, Plus } from "lucide-react";

export type Guests = { adults: number; children: number; infants: number; pets: number };

const ROWS: { key: keyof Guests; label: string; hint: string; max: number }[] = [
  { key: "adults", label: "Adults", hint: "Ages 13 or above", max: 16 },
  { key: "children", label: "Children", hint: "Ages 2–12", max: 15 },
  { key: "infants", label: "Infants", hint: "Under 2", max: 5 },
  { key: "pets", label: "Pets", hint: "Bringing a service animal?", max: 5 },
];

function StepButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex size-8 items-center justify-center rounded-full border border-[#b0b0b0] text-grey hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:border-line-soft disabled:text-line"
      {...props}
    />
  );
}

/** Adults / children / infants / pets counters. Infants and pets don't count as guests. */
export function GuestStepper({
  value,
  onChange,
  maxGuests,
}: {
  value: Guests;
  onChange: (value: Guests) => void;
  maxGuests?: number;
}) {
  const guests = value.adults + value.children;

  function change(key: keyof Guests, step: number) {
    const next = { ...value, [key]: Math.max(0, value[key] + step) };
    // Children, infants or pets need an adult with them.
    if (key !== "adults" && step > 0 && next.adults === 0) next.adults = 1;
    if (key === "adults" && next.adults === 0 && (next.children || next.infants || next.pets))
      return;
    onChange(next);
  }

  return (
    <div className="divide-y divide-line-soft">
      {ROWS.map((row) => {
        const atGuestLimit =
          (row.key === "adults" || row.key === "children") &&
          maxGuests !== undefined &&
          guests >= maxGuests;
        return (
          <div
            key={row.key}
            className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
          >
            <div>
              <div className="text-base font-semibold">{row.label}</div>
              <div className="text-sm text-grey">{row.hint}</div>
            </div>
            <div className="flex items-center gap-4">
              <StepButton
                aria-label={`Fewer ${row.label.toLowerCase()}`}
                disabled={value[row.key] === 0}
                onClick={() => change(row.key, -1)}
              >
                <Minus className="size-3.5" strokeWidth={2.5} />
              </StepButton>
              <span className="w-4 text-center">{value[row.key]}</span>
              <StepButton
                aria-label={`More ${row.label.toLowerCase()}`}
                disabled={value[row.key] >= row.max || atGuestLimit}
                onClick={() => change(row.key, 1)}
              >
                <Plus className="size-3.5" strokeWidth={2.5} />
              </StepButton>
            </div>
          </div>
        );
      })}
    </div>
  );
}
