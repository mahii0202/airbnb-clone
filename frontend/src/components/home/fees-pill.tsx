import { Tag } from "lucide-react";

/** Airbnb's floating reminder that shown prices already include every fee. */
export function FeesPill() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center md:bottom-8">
      <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-4 text-base font-semibold shadow-[0_6px_20px_rgb(0_0_0/0.2)]">
        <Tag className="size-5 -rotate-12 fill-rausch text-rausch" />
        Prices include all fees
      </div>
    </div>
  );
}
