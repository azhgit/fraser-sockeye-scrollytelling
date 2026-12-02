import { describe, expect, it } from "vitest";
import { cyclePeaks } from "./cycle";
import type { YearTotal } from "../../scripts/lib/aggregate";

const yr = (year: number, total: number): YearTotal => ({ year, total, streamCount: 1 });

// 2010 is high, 2014 is high, the years between are low.
const YEARS = [yr(2010, 100), yr(2011, 10), yr(2012, 20), yr(2013, 30), yr(2014, 60), yr(2015, 5)];

describe("cyclePeaks", () => {
  it("returns the years at the given step from the start year, with their totals", () => {
    const peaks = cyclePeaks(YEARS, { startYear: 2010, step: 4 });
    expect(peaks.map((p) => [p.year, p.total])).toEqual([
      [2010, 100],
      [2014, 60],
    ]);
  });

  it("marks a year as a local maximum when it is higher than both neighbouring years", () => {
    const peaks = cyclePeaks(YEARS, { startYear: 2010, step: 4 });
    // 2014 (60) beats 2013 (30) and 2015 (5). 2010 (100) has no earlier year, so it only needs to beat 2011 (10).
    expect(peaks.map((p) => p.isLocalMax)).toEqual([true, true]);
  });

  it("marks a year as not a local maximum when a neighbouring year is higher", () => {
    const peaks = cyclePeaks(YEARS, { startYear: 2011, step: 2 });
    // 2011 (10) < 2010 (100). 2013 (30) < 2014 (60). 2015 (5) < 2014 (60).
    expect(peaks.map((p) => [p.year, p.isLocalMax])).toEqual([
      [2011, false],
      [2013, false],
      [2015, false],
    ]);
  });

  it("skips a cycle year that has no data and compares only with neighbours that exist", () => {
    // No 2013 and no 2018. 2014 (60) is compared with 2015 (5) only.
    const gappy = [yr(2010, 100), yr(2011, 10), yr(2014, 60), yr(2015, 5), yr(2019, 7)];
    const peaks = cyclePeaks(gappy, { startYear: 2010, step: 4 });
    expect(peaks.map((p) => [p.year, p.isLocalMax])).toEqual([
      [2010, true],
      [2014, true],
    ]);
  });
});
