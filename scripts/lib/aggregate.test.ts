import { describe, expect, it } from "vitest";
import { aggregateByYear } from "./aggregate";
import type { StreamYear } from "./parse";

const row = (streamId: string, year: number, estimate: number): StreamYear => ({
  cuId: "1",
  cuName: "CU",
  streamId,
  year,
  estimate,
  lon: null,
  lat: null,
});

// Rows for one stream with the same estimate in every year of [from, to].
const fill = (streamId: string, from: number, to: number, estimate: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => row(streamId, from + i, estimate));

const opts = { fromYear: 1950, minCoverage: 0.7 };

describe("aggregateByYear", () => {
  it("sums the estimates of all streams for each year, in year order", () => {
    const rows = [...fill("A", 1950, 1952, 100), ...fill("B", 1950, 1952, 10)];
    expect(aggregateByYear(rows, opts)).toEqual([
      { year: 1950, total: 110, streamCount: 2 },
      { year: 1951, total: 110, streamCount: 2 },
      { year: 1952, total: 110, streamCount: 2 },
    ]);
  });

  it("ignores years before fromYear", () => {
    const rows = fill("A", 1948, 1951, 100);
    expect(aggregateByYear(rows, opts).map((t) => t.year)).toEqual([1950, 1951]);
  });

  it("keeps a stream at exactly the coverage threshold and drops one below it", () => {
    // Window is 1950-1959 = 10 years, so 7 years is exactly 70%.
    const rows = [
      ...fill("A", 1950, 1959, 100), // 10 of 10 years: kept
      ...fill("B", 1950, 1956, 10), // 7 of 10 years: kept (boundary)
      ...fill("C", 1950, 1955, 1), // 6 of 10 years: dropped
    ];
    const result = aggregateByYear(rows, opts);
    expect(result.map((t) => t.total)).toEqual([110, 110, 110, 110, 110, 110, 110, 100, 100, 100]);
    expect(result[0].streamCount).toBe(2);
  });

  it("counts a stream once per year and uses its largest estimate when rows repeat", () => {
    const rows = [row("A", 1950, 100), row("A", 1950, 150), row("B", 1950, 5)];
    expect(aggregateByYear(rows, opts)).toEqual([{ year: 1950, total: 155, streamCount: 2 }]);
  });
});
