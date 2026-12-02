import { expect, test } from "@playwright/test";
import { fmt, totalOf, years } from "./helpers";

// Reduced motion shows every chart in its finished state, so the numbers are stable to check.
test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

test.describe("peaks chapter", () => {
  test("bar heights are proportional to the data", async ({ page }) => {
    await page.goto("/");
    const bars = page.locator("#low").getByTestId("bar");
    const firstYear = years.find((d) => d.total === Math.max(...years.map((y) => y.total)))!.year; // the chart starts at the biggest year

    const h0 = (await bars.nth(0).boundingBox())!.height; // 2010
    const h1 = (await bars.nth(2022 - firstYear).boundingBox())!.height; // 2022
    const want = totalOf(2022) / totalOf(2010);
    expect(h1 / h0).toBeCloseTo(want, 1);
  });

  test("shows the count-up number as 26%, and a screen reader hears it once", async ({ page }) => {
    await page.goto("/");
    // 26% is the 2022 peak as a share of the 2010 peak, worked out by hand from the data (3,287,236 / 12,498,418).
    await expect(page.locator("#low [aria-hidden='true']", { hasText: "26%" })).toBeVisible();
    await expect(page.locator("#low .sr-only", { hasText: "26%" })).toHaveCount(1);
  });

  test("shows the value, year, and stream count when a bar is hovered", async ({ page }) => {
    await page.goto("/");
    await page.locator("#low ul li").nth(12).scrollIntoViewIfNeeded();
    await page.locator("#low ul li").nth(12).hover();
    const tip = page.locator("#low ul li").nth(12).locator("span[aria-hidden='true']");
    await expect(tip).toContainText(fmt(totalOf(2022)));
    await expect(tip).toContainText("2022");
    await expect(tip).toContainText("streams with data");
  });
});

test.describe("trend chart", () => {
  test("can be read year by year with the arrow keys", async ({ page }) => {
    await page.goto("/");
    const chart = page.getByRole("group", { name: /Line chart/ });
    const live = chart.locator("[aria-live='polite']"); // the chart's own reading area, not the table hint
    await chart.focus();

    await page.keyboard.press("End");
    await expect(live).toContainText(`2024: ${fmt(totalOf(2024))}`);
    await page.keyboard.press("ArrowLeft");
    await expect(live).toContainText(`2023: ${fmt(totalOf(2023))}`);
    await page.keyboard.press("Home");
    await expect(live).toContainText(`1950: ${fmt(totalOf(1950))}`);
  });

  test("has a table twin with one row per year", async ({ page }) => {
    await page.goto("/");
    await page.locator("#trend summary").click();
    await expect(page.locator("#trend tbody tr")).toHaveCount(years.length);
  });

  test("lists the newest year first, and the Year heading flips the order", async ({ page }) => {
    await page.goto("/");
    await page.locator("#trend summary").click();
    const firstYear = () => page.locator("#trend tbody tr").first().locator("th");
    const newest = years[years.length - 1].year;
    const oldest = years[0].year;
    const header = page.locator("#trend thead th").first();

    await expect(firstYear()).toHaveText(String(newest));
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await header.getByRole("button").click();
    await expect(firstYear()).toHaveText(String(oldest));
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await header.getByRole("button").click();
    await expect(firstYear()).toHaveText(String(newest));
  });
});
