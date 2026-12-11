"use client";

import { Modal } from "@/components/modal";
import { useApp } from "@/components/providers";
import { cn } from "@/lib/utils";

type Tab = "language" | "currency";

// The site is written in English only, so the region choice is informational for now.
const REGIONS = [
  { language: "English", region: "India" },
  { language: "English", region: "United States" },
  { language: "English", region: "United Kingdom" },
  { language: "English", region: "Australia" },
  { language: "English", region: "Canada" },
  { language: "English", region: "Singapore" },
];

const tileClass = "rounded-lg border px-3 py-2.5 text-left text-sm transition-colors hover:bg-wash";

export function LocaleModal({
  tab,
  onTabChange,
}: {
  tab: Tab | null;
  onTabChange: (tab: Tab | null) => void;
}) {
  const { currency, currencies, setCurrency } = useApp();

  return (
    <Modal
      open={tab !== null}
      onOpenChange={(open) => !open && onTabChange(null)}
      title="Languages and currency"
      className="max-w-[1032px]"
    >
      <div role="tablist" className="mb-8 flex gap-6 border-b border-line-soft">
        {(
          [
            ["language", "Language and region"],
            ["currency", "Currency"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => onTabChange(key)}
            className={cn(
              "-mb-px border-b-2 pb-3 text-sm font-semibold",
              tab === key ? "border-ink text-ink" : "border-transparent text-grey hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "language" ? (
        <section>
          <h3 className="mb-5 text-[22px] font-semibold">Choose a language and region</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {REGIONS.map((r, i) => (
              <div
                key={r.region}
                className={cn(tileClass, i === 0 ? "border-ink" : "border-transparent")}
              >
                <div>{r.language}</div>
                <div className="text-grey">{r.region}</div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section>
          <h3 className="mb-1 text-[22px] font-semibold">Choose a currency</h3>
          <p className="mb-5 text-sm text-grey">
            Prices are charged in Indian rupees. Other currencies are shown using reference rates.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {currencies.map((c) => (
              <button
                key={c.code}
                onClick={() => {
                  setCurrency(c.code);
                  onTabChange(null);
                }}
                className={cn(
                  tileClass,
                  c.code === currency.code ? "border-ink" : "border-transparent",
                )}
              >
                <div>{c.name}</div>
                <div className="text-grey">
                  {c.code} – {c.symbol}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </Modal>
  );
}
