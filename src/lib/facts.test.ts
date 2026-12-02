import { describe, expect, it } from "vitest";
import { buildFacts, checkClaims } from "./facts";
import type { Dataset } from "./data";

const META: Dataset["meta"] = {
  doi: "10.0000/test",
  license: "CC BY 4.0",
  citation: "Test citation.",
  fromYear: 1950,
  minCoverage: 0.7,
  streamsIncluded: 3,
};

const make = (totals: Record<number, number>): Dataset => ({
  meta: META,
  years: Object.entries(totals).map(([year, total]) => ({ year: +year, total, streamCount: 3 })),
});

// 2008-2022. The top of each four-year cycle (2010, 2014, 2018, 2022) is higher than the years beside it,
// and each is lower than the one before. The two lowest years are 2020 (2,000) and 2019 (3,000).
const DECLINING = make({
  2008: 5000, 2009: 6000, 2010: 100000, 2011: 10000, 2012: 8000, 2013: 12000, 2014: 60000,
  2015: 9000, 2016: 7000, 2017: 11000, 2018: 40000, 2019: 3000, 2020: 2000, 2021: 15000, 2022: 30000,
});

describe("buildFacts: basic facts", () => {
  it("writes the stream count, year range, year count, coverage, and the biggest year as text", () => {
    const { text } = buildFacts(DECLINING);
    expect(text.streamsIncluded).toBe("3");
    expect(text.firstYear).toBe("2008");
    expect(text.lastYear).toBe("2022");
    expect(text.yearCount).toBe("15");
    expect(text.coveragePct).toBe("70");
    expect(text.peakYear).toBe("2010");
    expect(text.peakTotal).toBe("100,000");
  });
});

describe("buildFacts: the two lowest years", () => {
  it("names them in year order, with each total, even though 2020 is the lowest", () => {
    const { text } = buildFacts(DECLINING);
    expect([text.lowYearA, text.lowYearB]).toEqual(["2019", "2020"]);
    expect([text.lowTotalA, text.lowTotalB]).toEqual(["3,000", "2,000"]);
  });
});

describe("buildFacts: the four-year cycle", () => {
  it("lists the cycle years and gives the last peak as a percent of the first", () => {
    const { text, number } = buildFacts(DECLINING);
    expect(text.peakYearsList).toBe("2010, 2014, 2018 and 2022");
    expect(text.cycleFirstYear).toBe("2010");
    expect(text.cycleLastYear).toBe("2022");
    expect(number.peakShare).toBe(30); // 30,000 is 30% of 100,000
  });

  it("writes the scope note and the citation from the dataset", () => {
    const { text } = buildFacts(DECLINING);
    expect(text.scopeNote).toBe(
      "Sum of 3 monitored streams with data in at least 70% of years since 1950. Not the total Fraser sockeye population.",
    );
    expect(text.citation).toBe("Test citation.");
  });
});

describe("buildFacts: claims the copy may make", () => {
  it("says the peaks are regular and shrinking when every cycle year beats its neighbours and each is lower than the last", () => {
    const { claims } = buildFacts(DECLINING);
    expect(claims["peaks-regular"]).toBe(true);
    expect(claims["peaks-declining"]).toBe(true);
  });

  it("says the peaks are regular but not shrinking when one peak is higher than the one before", () => {
    const rising = make({
      2008: 5000, 2009: 6000, 2010: 100000, 2011: 10000, 2012: 8000, 2013: 12000, 2014: 60000,
      2015: 9000, 2016: 7000, 2017: 11000, 2018: 70000, 2019: 3000, 2020: 2000, 2021: 15000, 2022: 30000,
    });
    const { claims } = buildFacts(rising);
    expect(claims["peaks-regular"]).toBe(true);
    expect(claims["peaks-declining"]).toBe(false);
  });

  it("says neither when a cycle year is not higher than the year beside it", () => {
    const broken = make({
      2008: 5000, 2009: 6000, 2010: 100000, 2011: 10000, 2012: 8000, 2013: 62000, 2014: 60000,
      2015: 9000, 2016: 7000, 2017: 11000, 2018: 40000, 2019: 3000, 2020: 2000, 2021: 15000, 2022: 30000,
    });
    const { claims } = buildFacts(broken);
    expect(claims["peaks-regular"]).toBe(false);
    expect(claims["peaks-declining"]).toBe(false);
  });
});

describe("checkClaims", () => {
  const facts = buildFacts(DECLINING);

  it("does nothing when every claim is true", () => {
    expect(() => checkClaims("Smaller peaks", ["peaks-regular", "peaks-declining"], facts)).not.toThrow();
  });

  it("throws an error that names the chapter and the claim when a claim is false", () => {
    const rising = make({
      2008: 5000, 2009: 6000, 2010: 100000, 2011: 10000, 2012: 8000, 2013: 12000, 2014: 60000,
      2015: 9000, 2016: 7000, 2017: 11000, 2018: 70000, 2019: 3000, 2020: 2000, 2021: 15000, 2022: 30000,
    });
    expect(() => checkClaims("Smaller peaks", ["peaks-declining"], buildFacts(rising))).toThrow(
      /Smaller peaks.*peaks-declining/,
    );
  });

  it("throws when a chapter claims something that does not exist", () => {
    const run = () => checkClaims("Smaller peaks", ["peaks-huge"], facts);
    expect(run).toThrow(/Smaller peaks/);
    expect(run).toThrow(/unknown claim "peaks-huge"/);
  });
});
