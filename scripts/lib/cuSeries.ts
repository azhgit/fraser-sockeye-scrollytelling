import { type AggregateOptions, selectStreams } from "./aggregate";
import type { StreamYear } from "./parse";

export type CuStatus = "low" | "mid" | "high" | "unknown";

export type CuOptions = AggregateOptions & {
  /** The years the latest state is read from, inclusive. */
  recent: [number, number];
  /** The years the long-term average is read from, inclusive. */
  baseline: [number, number];
  /** A ratio below `low` is "low", below `high` is "mid", otherwise "high". */
  thresholds: { low: number; high: number };
};

export type CuUnit = {
  cuId: string;
  cuName: string;
  /** Streams with enough data that this CU's numbers are built from. */
  streamCount: number;
  /** The average position of the streams, [longitude, latitude]. Null when no stream has a position. */
  center: [number, number] | null;
  /** The mean of the series over the recent years that have a point. Null when there are none. */
  recent: number | null;
  /** The same over the baseline years. */
  baseline: number | null;
  /** recent / baseline. Null when either is missing, or the baseline is 0. */
  ratio: number | null;
  /** "low", "mid", or "high" from the ratio. "unknown" when there is no ratio. */
  status: CuStatus;
  /** One point per year in which at least one stream reported. A year nobody reported is left out, not set to 0. */
  series: { year: number; total: number }[];
};

/** Each stream counts once, however many years it has. A stream with no position is left out. */
function centerOf(rows: StreamYear[]): [number, number] | null {
  const byStream = new Map<string, [number, number]>();
  for (const r of rows) {
    if (r.lon !== null && r.lat !== null) byStream.set(r.streamId, [r.lon, r.lat]);
  }
  if (byStream.size === 0) return null;
  const points = [...byStream.values()];
  return [points.reduce((a, p) => a + p[0], 0) / points.length, points.reduce((a, p) => a + p[1], 0) / points.length];
}

function statusOf(ratio: number | null, t: CuOptions["thresholds"]): CuStatus {
  if (ratio === null) return "unknown";
  return ratio < t.low ? "low" : ratio < t.high ? "mid" : "high";
}

/** The mean of the points inside [from, to]. Years without a point are not counted as 0. */
function meanBetween(series: { year: number; total: number }[], [from, to]: [number, number]): number | null {
  const inside = series.filter((p) => p.year >= from && p.year <= to);
  return inside.length === 0 ? null : inside.reduce((a, p) => a + p.total, 0) / inside.length;
}

function yearlyTotals(rows: StreamYear[]): { year: number; total: number }[] {
  const totals = new Map<number, number>();
  for (const r of rows) totals.set(r.year, (totals.get(r.year) ?? 0) + r.estimate);
  return [...totals.entries()].sort(([a], [b]) => a - b).map(([year, total]) => ({ year, total }));
}

export function buildCuSeries(rows: StreamYear[], opts: CuOptions): CuUnit[] {
  const byCu = new Map<string, StreamYear[]>();
  for (const r of selectStreams(rows, opts)) {
    byCu.set(r.cuId, [...(byCu.get(r.cuId) ?? []), r]);
  }
  return [...byCu.entries()]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([cuId, cuRows]) => {
      const series = yearlyTotals(cuRows);
      const recent = meanBetween(series, opts.recent);
      const baseline = meanBetween(series, opts.baseline);
      const ratio = recent === null || !baseline ? null : recent / baseline;
      return {
        cuId,
        cuName: cuRows[0].cuName,
        streamCount: new Set(cuRows.map((r) => r.streamId)).size,
        center: centerOf(cuRows),
        recent,
        baseline,
        ratio,
        status: statusOf(ratio, opts.thresholds),
        series,
      };
    });
}
