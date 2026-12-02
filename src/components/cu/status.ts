import type { CuStatus } from "../../../scripts/lib/cuSeries";

/**
 * How each status looks and reads. The colors are a diverging set: warm for low, neutral for mid, cool for high.
 * They passed the dataviz palette checks that apply to a diverging set on the map's dark surface: the worst
 * color-blind distance between neighbours is 13.6 (target 8 or more), and each is at least 3:1 against the surface.
 * The map needs hex values, so the same values are also CSS tokens in globals.css (--status-low and so on).
 * Status is never carried by color alone: the legend, the list, and the panel all say it in words.
 */
export const STATUS: Record<CuStatus, { color: string; label: string; short: string }> = {
  low: { color: "#f37344", label: "Less than half of its long-term average", short: "Under 50%" },
  mid: { color: "#abb2b6", label: "Between half and all of its long-term average", short: "50% to 99%" },
  high: { color: "#4087de", label: "At or above its long-term average", short: "100% or more" },
  unknown: { color: "#e4ecef", label: "No data in the recent years", short: "No recent data" },
};

/** The surface under the markers: the land color of Mapbox's dark style. A marker's ring uses it. */
export const MAP_SURFACE = "#1c1c1c";

export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;
