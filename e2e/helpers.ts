import type { Page } from "@playwright/test";
import raw from "../public/data/fraser-sockeye.json";
import cuRaw from "../public/data/cu-series.json";

/** The real data the page was built from. Tests read expected values from here, not from the page. */
export const years = raw.years;
export const totalOf = (year: number) => years.find((d) => d.year === year)!.total;
export const fmt = (n: number) => n.toLocaleString("en-CA");

/** Collect console errors and uncaught page errors. Call before `page.goto`. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

export const progressOf = (page: Page, selector: string) =>
  page.evaluate((s) => Number(document.querySelector(s)!.getAttribute("style")?.match(/--p:\s*([\d.]+)/)?.[1] ?? NaN), selector);

/** The per-CU data the map and the list were built from. */
export const cuUnits = cuRaw.units;
export const hasMapboxToken = Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN);
