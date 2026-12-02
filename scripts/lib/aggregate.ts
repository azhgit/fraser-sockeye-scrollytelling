import type { StreamYear } from "./parse";

export type AggregateOptions = { fromYear: number; minCoverage: number };
export type YearTotal = { year: number; total: number; streamCount: number };

export function aggregateByYear(rows: StreamYear[], opts: AggregateOptions): YearTotal[] {
  return aggregate(rows, opts).years;
}

export function aggregate(
  rows: StreamYear[],
  opts: AggregateOptions,
): { years: YearTotal[]; streamsIncluded: number } {
  const inWindow = largestPerStreamYear(rows.filter((r) => r.year >= opts.fromYear));
  const keep = streamsWithEnoughCoverage(inWindow, opts);

  const byYear = new Map<number, YearTotal>();
  for (const r of inWindow) {
    if (!keep.has(r.streamId)) continue;
    const t = byYear.get(r.year) ?? { year: r.year, total: 0, streamCount: 0 };
    t.total += r.estimate;
    t.streamCount += 1;
    byYear.set(r.year, t);
  }
  const years = [...byYear.values()].sort((a, b) => a.year - b.year);
  return { years, streamsIncluded: keep.size };
}

// The source can hold several rows for one stream in one year. Keep the largest.
function largestPerStreamYear(rows: StreamYear[]): StreamYear[] {
  const best = new Map<string, StreamYear>();
  for (const r of rows) {
    const key = `${r.streamId}|${r.year}`;
    const prev = best.get(key);
    if (!prev || r.estimate > prev.estimate) best.set(key, r);
  }
  return [...best.values()];
}

// A stream is kept when it has data in at least `minCoverage` of the years
// from `fromYear` to the last year that appears in the data.
function streamsWithEnoughCoverage(rows: StreamYear[], opts: AggregateOptions): Set<string> {
  const yearsByStream = new Map<string, Set<number>>();
  let lastYear = opts.fromYear;
  for (const r of rows) {
    lastYear = Math.max(lastYear, r.year);
    const years = yearsByStream.get(r.streamId) ?? new Set<number>();
    years.add(r.year);
    yearsByStream.set(r.streamId, years);
  }
  const windowLength = lastYear - opts.fromYear + 1;
  const keep = new Set<string>();
  for (const [streamId, years] of yearsByStream) {
    if (years.size / windowLength >= opts.minCoverage) keep.add(streamId);
  }
  return keep;
}
