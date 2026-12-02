import { expect, test, type Page } from "@playwright/test";
import { cuUnits, hasMapboxToken } from "./helpers";

test.use({ viewport: { width: 1440, height: 900 } });

/** The few Mapbox map methods these tests call. */
type TestMap = {
  queryRenderedFeatures(options: { layers: string[] }): { properties: { cuId: string } }[];
  getZoom(): number;
};

/** Run `fn` in the browser with the Mapbox map object, which the map element keeps for tests. */
const withMap = <T>(page: Page, fn: (map: TestMap) => T) =>
  page.evaluate(`(${fn.toString()})(document.querySelector("[data-cu-map]").__map)`) as Promise<T>;

test.describe("without a Mapbox token", () => {
  test.skip(hasMapboxToken, "this machine has a token");

  test("says the map is not set up, and the list still works", async ({ page }) => {
    await page.goto("/");
    await page.locator("#map").scrollIntoViewIfNeeded();
    await expect(page.getByText("The map is not set up in this build")).toBeVisible();
    await page.locator("#map ul button").first().click();
    await expect(page.locator("#cu-panel-title")).toBeVisible();
  });
});

test.describe("the map", () => {
  test.skip(!hasMapboxToken, "no Mapbox token in this environment");

  test("is not downloaded until the visitor scrolls near it", async ({ page }) => {
    const mapboxRequests: string[] = [];
    page.on("request", (r) => /mapbox\.com/.test(r.url()) && mapboxRequests.push(r.url()));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(mapboxRequests).toEqual([]);
    await expect(page.locator("[data-cu-map]")).toHaveCount(0);

    await page.locator("#map").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cu-map][data-ready='true']")).toBeAttached({ timeout: 40_000 });
    expect(mapboxRequests.length).toBeGreaterThan(0);
  });

  test("draws one circle for each unit and the boundary shapes", async ({ page }) => {
    await page.goto("/");
    await page.locator("#map").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cu-map][data-ready='true']")).toBeAttached({ timeout: 40_000 });
    await expect.poll(
      () => withMap(page, (m) => new Set(m.queryRenderedFeatures({ layers: ["cu-circles"] }).map((f) => f.properties.cuId)).size),
      { timeout: 20_000 },
    ).toBe(cuUnits.length);
    // 24 of the 28 units have an outline in the Fisheries and Oceans Canada data.
    await expect.poll(
      () => withMap(page, (m) => new Set(m.queryRenderedFeatures({ layers: ["cu-shapes-fill"] }).map((f) => f.properties.cuId)).size),
      { timeout: 20_000 },
    ).toBeGreaterThanOrEqual(21);
  });

  test("clicking a circle selects that unit", async ({ page }) => {
    await page.goto("/");
    await page.locator("#map").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cu-map][data-ready='true']")).toBeAttached({ timeout: 40_000 });
    const target = cuUnits.find((u) => u.status === "unknown")!; // not the unit the page opens on
    await expect.poll(() => withMap(page, (m) => m.queryRenderedFeatures({ layers: ["cu-circles"] }).length), { timeout: 20_000 }).toBeGreaterThan(0);

    const point = await page.evaluate(`(() => {
      const host = document.querySelector("[data-cu-map]"), map = host.__map;
      const f = map.queryRenderedFeatures({ layers: ["cu-circles"] }).find((x) => x.properties.cuName === ${JSON.stringify(target.cuName)});
      const p = map.project(f.geometry.coordinates), r = map.getCanvas().getBoundingClientRect();
      return { x: r.left + p.x, y: r.top + p.y };
    })()`) as { x: number; y: number };
    await page.mouse.click(point.x, point.y);

    await expect(page.locator("#cu-panel-title")).toHaveText(target.cuName);
    await expect(page.locator(`#map button[aria-pressed="true"]`)).toContainText(target.cuName);
  });

  test("lets the page scroll when the mouse wheel is over it", async ({ page }) => {
    await page.goto("/");
    await page.locator("#map").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cu-map][data-ready='true']")).toBeAttached({ timeout: 40_000 });
    const box = (await page.locator("[data-cu-map]").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const [y0, zoom0] = [await page.evaluate(() => scrollY), await withMap(page, (m) => m.getZoom())];
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0);
    // A zoom starts about 100 ms after the wheel turns, so wait for it before reading. Without this wait the
    // test passes even when the map does take the wheel.
    await page.waitForTimeout(1000);
    expect(await withMap(page, (m) => m.getZoom())).toBe(zoom0); // the map did not take the wheel
  });

  test("keeps the canvas the same size as its container when the window changes", async ({ page }) => {
    await page.goto("/");
    await page.locator("#map").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cu-map][data-ready='true']")).toBeAttached({ timeout: 40_000 });
    for (const [w, h] of [[1000, 700], [390, 844], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await expect
        .poll(() => page.evaluate(`(() => { const host = document.querySelector("[data-cu-map]"), c = host.__map.getCanvas(); return c.clientWidth === host.clientWidth && c.clientHeight === host.clientHeight; })()`))
        .toBe(true);
    }
  });
});
