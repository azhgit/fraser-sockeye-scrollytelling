import { expect, test } from "@playwright/test";

const FINAL = /^translate\(570 70\) rotate\(0\)/; // the fish at the spawning grounds, level and facing right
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

  test("the fish follows the scroll, swims level at the end, and swims back when you scroll up", async ({ page }) => {
    await page.goto("/");
    // Waiting at the ocean. Poll: the start pose is only set once the page has hydrated, which is slow on CI.
    await expect.poll(() => fishTransform(page)).toMatch(/^translate\(260 470\)/);

    const figureTop = await page.locator("#journey figure").evaluate((e) => e.getBoundingClientRect().top + scrollY);
    const at = async (screenShare: number) => {
      await page.evaluate((y) => window.scrollTo(0, y), figureTop - 900 * screenShare);
      await page.waitForTimeout(500);
      return (await fishTransform(page))!;
    };
    const middle = await at(0.3);
    expect(middle).not.toMatch(/^translate\(260 470\)/); // part-way along
    expect(middle).not.toMatch(FINAL);

    expect(await at(0)).toMatch(FINAL); // finished, level, facing right
    expect(await at(0.3)).toBe(middle); // scrolling back puts it where it was
    expect(await at(0.9)).toMatch(/^translate\(260 470\)/);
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
