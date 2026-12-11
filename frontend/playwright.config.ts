import { defineConfig, devices } from "@playwright/test";

// Smoke tests against a running site: production by default, or set BASE_URL
// (e.g. BASE_URL=http://localhost:3000 npm run test:e2e). They only read data and log in,
// so they are safe to run against production.
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 1, // the API machine may need a few seconds to wake up
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "https://staybnb-web-omega.vercel.app",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] }, grep: /@phone/ },
  ],
});
