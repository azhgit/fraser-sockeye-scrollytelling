import { expect, test } from "@playwright/test";
import { progressOf } from "./helpers";

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("plays the trend chart by itself when it comes into view, without holding the page still", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".pin-spacer")).toHaveCount(0); // nothing is pinned
    // Waiting, not yet played. Poll: the value is only set once the page has hydrated, which is slow on CI.
    await expect.poll(() => progressOf(page, "#trend")).toBe(0);

    await page.locator("#trend").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const y = await page.evaluate(() => scrollY);
    // The visitor does not scroll again. It plays on its own clock.
    await expect.poll(() => progressOf(page, "#trend"), { timeout: 12_000 }).toBe(1);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(2);
  });

  test("smooth scroll is on", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/lenis/);
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("plays the trend chart by itself here too, and nothing is pinned", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
    await page.locator("#trend").scrollIntoViewIfNeeded();
    await expect.poll(() => progressOf(page, "#trend"), { timeout: 12_000 }).toBe(1);
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("turns smooth scroll and the hero animation off, and shows the finished chart", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    expect(await page.locator(".fish-swim").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect(await page.locator(".fish-wave").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.locator("#trend").scrollIntoViewIfNeeded();
    expect(await progressOf(page, "#trend")).toBeNaN(); // never touched: the CSS default of 1 shows the whole chart
  });
});

test.describe("the hero fish", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const fish = (page: import("@playwright/test").Page) => page.getByRole("button", { name: /^Salmon/ });
  const layer = (page: import("@playwright/test").Page) => page.locator(".fish-nudge");

  test("can be clicked once it has settled, and then rolls up and down by itself", async ({ page }) => {
    await page.goto("/");
    await expect(fish(page)).toBeEnabled({ timeout: 8000 });
    await expect(layer(page)).toHaveAttribute("data-nudging", "false");

    await fish(page).click();
    await expect(layer(page)).toHaveAttribute("data-nudging", "true");
    // It moves, then comes to rest again.
    await expect.poll(() => layer(page).evaluate((e) => getComputedStyle(e).transform), { timeout: 1500 }).not.toBe("none");
    await expect(layer(page)).toHaveAttribute("data-nudging", "false", { timeout: 7000 });
  });

  test("is a decoration, not a button, until it has settled", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("button.fish-swim")).toBeDisabled();
    await expect(page.locator("button.fish-swim")).toHaveAttribute("aria-hidden", "true");
  });
});

test.describe("the hero fish with reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("stays a decoration: it is disabled and hidden from assistive technology", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(1000);
    await expect(page.locator("button.fish-swim")).toBeDisabled();
    await expect(page.locator("button.fish-swim")).toHaveAttribute("aria-hidden", "true");
  });
});
