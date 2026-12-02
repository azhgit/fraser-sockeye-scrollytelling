import type { CuOptions } from "./cuSeries";

/** Which streams count. Used by every output, so the national totals and the per-CU numbers agree. */
export const STREAMS = { fromYear: 1950, minCoverage: 0.7 };

/**
 * How a CU's latest state is compared with its past.
 * The recent window is 4 years because Fraser sockeye peak every 4 years: one full cycle, so the window
 * is not biased toward a peak or a trough. The thresholds are 50% (less than half the long-term average)
 * and 100% (at or above it).
 */
export const CU_SETTINGS: CuOptions = {
  ...STREAMS,
  recent: [2021, 2024],
  baseline: [1990, 2020],
  thresholds: { low: 0.5, high: 1 },
};
