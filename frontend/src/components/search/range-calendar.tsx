"use client";

import { DayPicker, type DateRange, type Matcher } from "react-day-picker";

import { cn } from "@/lib/utils";

/**
 * Two-month date-range calendar styled like Airbnb's: round black start/end days, a grey band
 * between them, past and booked days struck through.
 */
export function RangeCalendar({
  value,
  onChange,
  disabled = [],
  months = 2,
  className,
}: {
  value: DateRange | undefined;
  onChange: (range: DateRange | undefined) => void;
  disabled?: Matcher[];
  months?: number;
  className?: string;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <DayPicker
      mode="range"
      numberOfMonths={months}
      selected={value}
      onSelect={onChange}
      // Booked nights can't sit inside the chosen range.
      excludeDisabled
      min={1}
      disabled={[{ before: today }, ...disabled]}
      startMonth={today}
      weekStartsOn={0}
      showOutsideDays={false}
      className={cn("text-ink", className)}
      classNames={{
        months: "relative flex flex-col gap-8 md:flex-row md:gap-12",
        month: "flex flex-col gap-4",
        month_caption: "flex h-9 items-center justify-center",
        caption_label: "text-base font-semibold",
        nav: "absolute inset-x-0 top-0 flex h-9 items-center justify-between",
        button_previous:
          "flex size-8 items-center justify-center rounded-full hover:bg-wash disabled:opacity-30",
        button_next:
          "flex size-8 items-center justify-center rounded-full hover:bg-wash disabled:opacity-30",
        chevron: "size-4 fill-ink",
        weekdays: "flex",
        weekday: "w-12 text-center text-xs font-semibold text-grey",
        week: "mt-0.5 flex",
        day: "group/day relative size-12 p-0 text-center text-sm font-semibold",
        day_button:
          "relative z-10 mx-auto flex size-12 items-center justify-center rounded-full border border-transparent hover:border-ink disabled:hover:border-transparent",
        today: "[&>button]:underline",
        selected: "",
        range_start:
          "bg-gradient-to-r from-transparent from-50% to-wash to-50% [&>button]:bg-ink [&>button]:text-white",
        range_end:
          "bg-gradient-to-l from-transparent from-50% to-wash to-50% [&>button]:bg-ink [&>button]:text-white",
        range_middle: "bg-wash",
        disabled: "text-[#b0b0b0] line-through [&>button]:cursor-default",
        outside: "invisible",
        hidden: "invisible",
      }}
    />
  );
}
