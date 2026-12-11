// The app's name lives here and nowhere else, so renaming the product is a one-line change.
export const APP_NAME = "Staybnb";

export const APP_DESCRIPTION = "Holiday homes, villas, cabins and more.";

// The FastAPI backend. The browser never calls it directly: it calls /api/* on this site and
// Next.js proxies the request (see next.config.ts), so the session cookie stays first-party.
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

export const DEMO_ACCOUNTS = [
  { label: "Guest", email: "guest@demo.com", password: "demo1234" },
  { label: "Host", email: "host@demo.com", password: "demo1234" },
] as const;

// Cookie holding the visitor's chosen display currency (prices are always charged in INR).
export const CURRENCY_COOKIE = "currency";
