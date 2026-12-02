import { expect, test } from "@playwright/test";
import { progressOf } from "./helpers";

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("pins the trend chapter and drives --p from 0 to 1", async ({ page }) => {
    await page.goto("/");
    const spacer = page.locator("#trend").locator("xpath=..");
    await expect(spacer).toHaveClass(/pin-spacer/);

    const { start, vh } = await spacer.evaluate((el) => ({ start: el.getBoundingClientRect().top + scrollY, vh: innerHeight }));
    const pinLength = 1.5 * vh; // the chapter pins for 150% of the viewport height

    await page.evaluate((y) => scrollTo(0, y), start + pinLength * 0.5);
    await expect.poll(() => progressOf(page, "#trend")).toBeCloseTo(0.5, 1);
    expect((await page.locator("#trend").boundingBox())!.y).toBeCloseTo(0, 0); // held at the top while pinned

    await page.evaluate((y) => scrollTo(0, y), start + pinLength + 300);
    await expect.poll(() => progressOf(page, "#trend")).toBe(1);
  });

  test("smooth scroll is on", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/lenis/);
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("stacks the chapters: nothing is pinned and --p is left at its default", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
    await page.locator("#trend").scrollIntoViewIfNeeded();
    expect(await progressOf(page, "#trend")).toBeNaN(); // no inline value: the CSS default of 1 applies
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("turns smooth scroll, pinning, and the hero animation off", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
    expect(await page.locator(".fish-swim").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});
