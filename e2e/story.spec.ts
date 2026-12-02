import { expect, test } from "@playwright/test";
import { collectErrors, years } from "./helpers";

test("shows the headline, every chapter, and the data credit, with no console errors", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wild swings, and recent lows");
  await expect(page.getByText(`This is what ${years.length} years of monitoring shows.`)).toBeVisible();
  for (const name of ["Home is upriver", "Year by year", "Smaller peaks, a deeper low", "Where it happened", "About this data"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeAttached();
  }
  await expect(page.getByText("doi:10.5281/zenodo.19959144")).toBeAttached();
  await expect(page.getByText("Not an official product of the Pacific Salmon Foundation.")).toBeAttached();
  expect(errors).toEqual([]);
});

for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]] as const) {
  test(`has no horizontal scroll on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
  });
}
