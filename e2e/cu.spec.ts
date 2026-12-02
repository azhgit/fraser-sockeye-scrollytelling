import { expect, test } from "@playwright/test";
import { collectErrors, cuUnits } from "./helpers";

// These tests do not need the map. The list and the panel are how a keyboard user picks a unit,
// and they have to work when the map cannot load, so they must work with no Mapbox token.
test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

const mostStreams = [...cuUnits].sort((a, b) => b.streamCount - a.streamCount)[0];

test.describe("conservation units: list and panel", () => {
  test("lists every unit, and opens on the one with the most streams", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#map ul button[aria-pressed]")).toHaveCount(cuUnits.length);
    await expect(page.locator("#cu-panel-title")).toHaveText(mostStreams.cuName);
    await expect(page.locator(`#map button[aria-pressed="true"]`)).toHaveCount(1);
  });

  test("picking a unit from the list shows it, and says plainly when it has no recent data", async ({ page }) => {
    await page.goto("/");
    const widgeon = cuUnits.find((u) => u.status === "unknown")!;
    await page.locator("#map ul button", { hasText: widgeon.cuName }).click();
    await expect(page.locator("#cu-panel-title")).toHaveText(widgeon.cuName);
    await expect(page.locator("#map section[aria-labelledby='cu-panel-title']")).toContainText("No data in the recent years");
    await expect(page.getByRole("img", { name: /There is no data in 2021 to 2024/ })).toBeAttached();
  });

  test("tells the reader how thin the sample is", async ({ page }) => {
    await page.goto("/");
    const single = cuUnits.find((u) => u.streamCount === 1)!;
    await page.locator("#map ul button", { hasText: single.cuName }).click();
    await expect(page.locator("#map section[aria-labelledby='cu-panel-title']")).toContainText("Based on 1 monitored stream.");
    await expect(page.locator("#map section[aria-labelledby='cu-panel-title']")).toContainText("not the whole conservation unit");
    await page.locator("#map ul button", { hasText: mostStreams.cuName }).click();
    await expect(page.locator("#map section[aria-labelledby='cu-panel-title']")).toContainText(`Based on ${mostStreams.streamCount} monitored streams.`);
  });

  test("can be operated from the keyboard", async ({ page }) => {
    await page.goto("/");
    const target = cuUnits.find((u) => u.status === "high")!;
    const button = page.locator("#map ul button", { hasText: target.cuName });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#cu-panel-title")).toHaveText(target.cuName);
    await expect(button).toHaveAttribute("aria-pressed", "true");
  });

  test("shows which unit is chosen in the list with more than a shade of color", async ({ page }) => {
    await page.goto("/");
    const chosen = page.locator('#map button[aria-pressed="true"]');
    const other = page.locator('#map button[aria-pressed="false"]').first();
    await expect(chosen.locator("svg")).toHaveCount(1); // a tick, which the others do not have
    await expect(other.locator("svg")).toHaveCount(0);
    const style = (l: typeof chosen) => l.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, ring: getComputedStyle(el).boxShadow }));
    const [a, b] = [await style(chosen), await style(other)];
    expect(a.ring).not.toBe("none"); // an outline around the row
    expect(b.ring).toBe("none");
    expect(a.bg).not.toBe(b.bg); // and a different background
  });

  test("lists the newest year first in a unit's table, and the Year heading flips it", async ({ page }) => {
    await page.goto("/");
    const panel = page.locator("#map section[aria-labelledby='cu-panel-title']");
    await panel.locator("summary").click();
    const firstYear = () => panel.locator("tbody tr").first().locator("th");
    const years = mostStreams.series.map((p) => p.year);
    await expect(firstYear()).toHaveText(String(Math.max(...years)));
    await panel.locator("thead th").first().getByRole("button").click();
    await expect(firstYear()).toHaveText(String(Math.min(...years)));
  });

  test("has a table twin with one row for each year that has data", async ({ page }) => {
    await page.goto("/");
    await page.locator("#map section[aria-labelledby='cu-panel-title'] summary").click();
    await expect(page.locator("#map section[aria-labelledby='cu-panel-title'] tbody tr")).toHaveCount(mostStreams.series.length);
  });

  test("shows the legend counts and the copy numbers that the data gives", async ({ page }) => {
    await page.goto("/");
    const n = (s: string) => cuUnits.filter((u) => u.status === s).length;
    const legend = page.getByRole("list", { name: "Legend" });
    await expect(legend).toContainText(`Under 50% (${n("low")})`);
    await expect(legend).toContainText(`50% to 99% (${n("mid")})`);
    await expect(legend).toContainText(`100% or more (${n("high")})`);
    await expect(legend).toContainText(`No recent data (${n("unknown")})`);

    // Counted here from the statuses, not read back from the code that wrote the copy.
    const withRatio = cuUnits.filter((u) => u.status !== "unknown").length;
    const below = n("low") + n("mid");
    const single = cuUnits.filter((u) => u.streamCount === 1).length;
    const copy = page.locator("#map p").first().locator("xpath=..");
    await expect(copy).toContainText(`Of the ${withRatio} units that can be compared, ${below} were below it.`);
    await expect(copy).toContainText(`${single} of the ${cuUnits.length} units rest on a single monitored stream`);
  });

  test("shows the data credit and the licence for the outlines", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Contains information licensed under the Open Government Licence - Canada.")).toBeAttached();
    await expect(page.getByText("© Mapbox © OpenStreetMap contributors")).toBeAttached();
  });

  test("loads with no console errors", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await page.locator("#map").scrollIntoViewIfNeeded();
    expect(errors.filter((e) => !/mapbox|WebGL|GL Driver/i.test(e))).toEqual([]);
  });

});
