import type { YearTotal } from "../../scripts/lib/aggregate";

export type CyclePeak = { year: number; total: number; isLocalMax: boolean };

/**
 * The years `startYear`, `startYear + step`, ... up to the last year in the data.
 * `isLocalMax` says whether that year is higher than the years right before and after it.
 * A year with a missing neighbour is compared only with the neighbour that exists.
 */
export function cyclePeaks(
  years: YearTotal[],
  { startYear, step }: { startYear: number; step: number },
): CyclePeak[] {
  const byYear = new Map(years.map((d) => [d.year, d.total]));
  const last = Math.max(...years.map((d) => d.year));
  const out: CyclePeak[] = [];
  for (let year = startYear; year <= last; year += step) {
    const total = byYear.get(year);
    if (total === undefined) continue;
    const neighbours = [byYear.get(year - 1), byYear.get(year + 1)].filter(
      (n): n is number => n !== undefined,
    );
    out.push({ year, total, isLocalMax: neighbours.every((n) => total > n) });
  }
  return out;
}
