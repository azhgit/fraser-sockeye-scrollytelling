import { describe, expect, it } from "vitest";
import { buildCuSeries } from "./cuSeries";
import type { StreamYear } from "./parse";

const row = (cuId: string, streamId: string, year: number, estimate: number, lon = -122, lat = 50): StreamYear => ({
  cuId,
  cuName: `CU ${cuId}`,
  streamId,
  year,
  estimate,
  lon,
  lat,
});

/** One stream, the same estimate in every year of [from, to], except the years in `skip`. */
const stream = (cuId: string, streamId: string, from: number, to: number, estimate: number, skip: number[] = [], lon = -122, lat = 50) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)
    .filter((y) => !skip.includes(y))
    .map((y) => row(cuId, streamId, y, estimate, lon, lat));

const OPTS = {
  fromYear: 2000,
  minCoverage: 0.7,
  recent: [2008, 2009] as [number, number],
  baseline: [2000, 2007] as [number, number],
  thresholds: { low: 0.5, high: 1 },
};

describe("buildCuSeries: which streams count", () => {
  it("counts only streams with data in enough years, and reports how many each CU has", () => {
    const rows = [
      ...stream("1", "A", 2000, 2009, 100), // 10 of 10 years: kept
      ...stream("1", "B", 2000, 2005, 100), // 6 of 10 years: dropped
      ...stream("2", "C", 2000, 2009, 5, [2003, 2004]), // 8 of 10 years: kept
    ];
    const units = buildCuSeries(rows, OPTS);
    expect(units.map((u) => [u.cuId, u.streamCount])).toEqual([
      ["1", 1],
      ["2", 1],
    ]);
  });
});

describe("buildCuSeries: the yearly series", () => {
  it("adds up the streams that reported each year, and leaves out a year when none of them did", () => {
    const rows = [
      ...stream("1", "A", 2000, 2009, 100, [2007]), // 9 of 10 years
      ...stream("1", "B", 2000, 2009, 10, [2005, 2006, 2007]), // 7 of 10 years: exactly at the threshold, kept
    ];
    const [unit] = buildCuSeries(rows, OPTS);
    expect(unit.series).toEqual([
      { year: 2000, total: 110 },
      { year: 2001, total: 110 },
      { year: 2002, total: 110 },
      { year: 2003, total: 110 },
      { year: 2004, total: 110 },
      { year: 2005, total: 100 }, // only A reported
      { year: 2006, total: 100 },
      // 2007: neither stream reported, so there is no point. It is not zero.
      { year: 2008, total: 110 },
      { year: 2009, total: 110 },
    ]);
  });
});

describe("buildCuSeries: where the CU is", () => {
  it("puts the CU at the average position of its streams, counting each stream once", () => {
    const rows = [
      ...stream("1", "A", 2000, 2009, 100, [], -120, 50), // 10 rows
      ...stream("1", "B", 2000, 2009, 100, [2005, 2006], -122, 52), // 8 rows. Averaging by row would pull the point toward A.
    ];
    const [unit] = buildCuSeries(rows, OPTS);
    expect(unit.center).toEqual([-121, 51]);
  });

  it("ignores a stream whose position is unknown, and has no position when none is known", () => {
    const unknown = (cuId: string, streamId: string) =>
      stream(cuId, streamId, 2000, 2009, 100).map((r) => ({ ...r, lon: null, lat: null }));
    const rows = [
      ...stream("1", "A", 2000, 2009, 100, [], -120, 50),
      ...unknown("1", "B"), // kept, but placed nowhere: must not drag the average toward (0, 0)
      ...unknown("2", "C"),
    ];
    const units = buildCuSeries(rows, OPTS);
    expect(units.map((u) => u.center)).toEqual([[-120, 50], null]);
  });
});

/** One stream: 100 in each baseline year (2000-2007, except 2003), then `recent2008` and `recent2009`. */
const trend = (cuId: string, recent2008: number, recent2009: number, streamId = "A") => [
  ...stream(cuId, streamId, 2000, 2007, 100, [2003]),
  row(cuId, streamId, 2008, recent2008),
  row(cuId, streamId, 2009, recent2009),
];

describe("buildCuSeries: recent against long term", () => {
  it("averages the recent and the baseline years that have data, and divides one by the other", () => {
    // Baseline: 100 in seven years. 2003 has no data, so it is not counted as a 0 (that would give 87.5).
    // Recent: (40 + 60) / 2 = 50.
    const [unit] = buildCuSeries(trend("1", 40, 60), OPTS);
    expect([unit.recent, unit.baseline, unit.ratio]).toEqual([50, 100, 0.5]);
  });
});

describe("buildCuSeries: status", () => {
  // The baseline is 100, so a recent value of N is a ratio of N / 100.
  it.each([
    [0, "low"],
    [49, "low"],
    [50, "mid"], // exactly at the low threshold is not low
    [99, "mid"],
    [100, "high"], // exactly at the high threshold is high
    [673, "high"],
  ])("a recent value of %s against a baseline of 100 is %s", (recent, status) => {
    const [unit] = buildCuSeries(trend("1", recent, recent), OPTS);
    expect(unit.status).toBe(status);
  });
});

describe("buildCuSeries: when there is nothing to compare", () => {
  it("is unknown, not zero, when no stream reported in the recent years, and keeps the series it has", () => {
    const rows = [
      ...stream("1", "A", 2000, 2007, 100), // 8 of 10 years: kept. Nothing in 2008 or 2009.
      ...stream("2", "B", 2000, 2009, 100), // makes 2009 the last year of the data
    ];
    const unit = buildCuSeries(rows, OPTS).find((u) => u.cuId === "1")!;
    expect([unit.recent, unit.baseline, unit.ratio, unit.status]).toEqual([null, 100, null, "unknown"]);
    expect(unit.series).toHaveLength(8);
  });

  it("is unknown rather than infinite when the long-term average is 0", () => {
    const [unit] = buildCuSeries(
      [...stream("1", "A", 2000, 2007, 0), row("1", "A", 2008, 5), row("1", "A", 2009, 5)],
      OPTS,
    );
    expect([unit.baseline, unit.ratio, unit.status]).toEqual([0, null, "unknown"]);
  });
});
