export type DisplayCurrency = { code: string; symbol: string; per_million_inr: number };

export const INR: DisplayCurrency = { code: "INR", symbol: "₹", per_million_inr: 1_000_000 };

/**
 * Format an amount stored in paise in the visitor's chosen currency.
 * Everything is stored and charged in INR; other currencies are a display conversion only:
 * rupees * per_million_inr / 1,000,000, rounded to a whole unit like Airbnb shows prices.
 */
export function formatMoney(paise: number, currency: DisplayCurrency = INR) {
  const amount = ((paise / 100) * currency.per_million_inr) / 1_000_000;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency.code,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(amount);
}
