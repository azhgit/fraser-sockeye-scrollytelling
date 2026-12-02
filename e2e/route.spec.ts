import { expect, test } from "@playwright/test";

const FINAL = /^translate\(400 50\) rotate\(-90\)/; // the fish at the spawning grounds, facing straight up
const fishTransform = (page: import("@playwright/test").Page) =>
  page.locator("#journey figure svg g[transform]").getAttribute("transform");

for (const [name, viewport] of [
  ["a large laptop", { width: 1440, height: 900 }],
  ["a small laptop", { width: 1280, height: 720 }],
  ["a phone", { width: 390, height: 844 }],
] as const) {
  test(`the whole route fits on one screen on ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const box = (await page.locator("#journey figure svg").boundingBox())!;
    expect(box.height).toBeLessThan(viewport.height);
  });
}

test.describe("on a laptop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the fish swims the whole route by itself when it comes into view", async ({ page }) => {
    await page.goto("/");
    const start = await fishTransform(page);
    expect(start).toMatch(/^translate\(300 470\)/); // waiting at the ocean

    await page.locator("#journey figure").scrollIntoViewIfNeeded();
    const seen = new Set<string>();
    await expect
      .poll(
        async () => {
          const t = (await fishTransform(page))!;
          seen.add(t.replace(/(\d+\.\d)\d+/g, "$1"));
          return FINAL.test(t);
        },
        { timeout: 12_000, intervals: [200] },
      )
      .toBe(true);
    expect(seen.size).toBeGreaterThan(5); // it moved through many positions on the way, it did not jump
  });

  test("the heading scrolls with the page and is not held in place", async ({ page }) => {
    await page.goto("/");
    const heading = page.getByRole("heading", { level: 2, name: "Home is upriver" });
    await heading.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const [top0, y0] = [(await heading.boundingBox())!.y, await page.evaluate(() => scrollY)];
    await page.evaluate(() => window.scrollBy(0, 160));
    await page.waitForTimeout(300);
    const [top1, y1] = [(await heading.boundingBox())!.y, await page.evaluate(() => scrollY)];
    // The heading moved up by exactly as far as the page scrolled.
    expect(Math.round(top0 - top1)).toBe(Math.round(y1 - y0));
  });
});

test.describe("with reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("shows the finished route at once", async ({ page }) => {
    await page.goto("/");
    expect(await fishTransform(page)).toMatch(FINAL);
  });
});
