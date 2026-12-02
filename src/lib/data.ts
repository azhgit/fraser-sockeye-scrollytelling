import raw from "../../public/data/fraser-sockeye.json";
import type { YearTotal } from "../../scripts/lib/aggregate";
import type { Dataset } from "../../scripts/lib/build";

export type { Dataset, YearTotal };

// The JSON is built by `npm run build:data`. Importing it here bundles the 4 KB file at build time.
export const dataset: Dataset = raw;

export const nf = new Intl.NumberFormat("en-CA");

/** The n years with the smallest totals, lowest first. */
export function lowestYears(d: Dataset, n: number) {
  return [...d.years].sort((a, b) => a.total - b.total).slice(0, n);
}

/** The year with the largest total. */
export function peakYear(d: Dataset) {
  return d.years.reduce((a, b) => (b.total > a.total ? b : a));
}
