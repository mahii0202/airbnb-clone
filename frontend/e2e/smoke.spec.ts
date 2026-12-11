import { expect, test, type Page } from "@playwright/test";

async function logInAsGuest(page: Page) {
  await page.getByRole("button", { name: "Log in" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /guest@demo\.com/ }).click();
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog).toBeHidden();
}

test.describe("desktop", () => {
  test.skip(({ isMobile }) => isMobile, "desktop layout only");

  test("home shows rows of listings with prices", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    await expect(page.getByText(/for \d+ nights/).first()).toBeVisible();
  });

  test("search by destination lists matching homes", async ({ page }) => {
    await page.goto("/");
    const where = page.getByRole("textbox", { name: /^Where/ });
    await where.click();
    // The suggestions panel opens only once React is running, so typing isn't lost.
    await expect(page.getByText("Suggested destinations")).toBeVisible();
    await where.fill("Goa");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/location=Goa/);
    await expect(page.getByRole("heading", { level: 1, name: /\d+ homes? in Goa/i })).toBeVisible();
  });

  test("listing page shows details and the booking card", async ({ page }) => {
    await page.goto("/rooms/3");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Reserve|Check availability/ }).first(),
    ).toBeVisible();
    await expect(page.getByText(/reviews?/).first()).toBeVisible();
  });

  test("dated listing page prices the whole stay", async ({ page }) => {
    await page.goto("/rooms/3?check_in=2027-02-05&check_out=2027-02-07&adults=2");
    await expect(page.getByText(/for 2 nights/).first()).toBeVisible();
  });

  test("guest can log in and see trips", async ({ page }) => {
    await page.goto("/");
    await logInAsGuest(page);
    await page.goto("/trips");
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Upcoming/ })).toBeVisible();
  });

  test("unknown pages return the not-found page", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
  });
});

test("phone shows the search pill and tab bar @phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Where to\?/ })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Explore" })).toBeVisible();
  await nav.getByRole("link", { name: "Wishlists" }).click();
  await expect(page).toHaveURL(/\/wishlists/);
});
