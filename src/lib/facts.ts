import { cyclePeaks } from "./cycle";
import { type Dataset, lowestYears, nf, peakYear } from "./data";

export type Facts = {
  text: {
    streamsIncluded: string;
    firstYear: string;
    lastYear: string;
    yearCount: string;
    coveragePct: string;
    peakYear: string;
    peakTotal: string;
    lowYearA: string;
    lowYearB: string;
    lowTotalA: string;
    lowTotalB: string;
    peakYearsList: string;
    cycleFirstYear: string;
    cycleLastYear: string;
    scopeNote: string;
    citation: string;
  };
  number: {
    /** The last cycle peak as a percent of the first, rounded. */
    peakShare: number;
  };
  /** Statements the copy may make. A chapter that claims one must have it true, or the build fails. */
  claims: {
    /** At least three cycle years, and each is higher than the years beside it. */
    "peaks-regular": boolean;
    /** The peaks are regular, and each is lower than the one before. */
    "peaks-declining": boolean;
  };
};

export type FactId = keyof Facts["text"];
export type ClaimId = keyof Facts["claims"];

/** [2010, 2014, 2018, 2022] becomes "2010, 2014, 2018 and 2022". */
function listYears(ys: number[]) {
  return ys.length < 2 ? ys.join("") : `${ys.slice(0, -1).join(", ")} and ${ys[ys.length - 1]}`;
}

/** The four-year rhythm. It starts at the biggest year and steps by four. */
export function cycleOf(dataset: Dataset) {
  return cyclePeaks(dataset.years, { startYear: peakYear(dataset).year, step: 4 });
}

/** Every number and name the copy needs, worked out from the data, so the copy never repeats a number by hand. */
export function buildFacts(dataset: Dataset): Facts {
  const { meta, years } = dataset;
  const peak = peakYear(dataset);
  // The two smallest totals, listed in year order so the copy reads "2019 and 2020".
  const [lowA, lowB] = lowestYears(dataset, 2).sort((a, b) => a.year - b.year);
  const cycle = cycleOf(dataset);
  const cycleFirst = cycle[0];
  const cycleLast = cycle[cycle.length - 1];
  const coveragePct = Math.round(meta.minCoverage * 100);
  const regular = cycle.length >= 3 && cycle.every((c) => c.isLocalMax);
  const declining = regular && cycle.every((c, i) => i === 0 || c.total < cycle[i - 1].total);

  return {
    text: {
      streamsIncluded: String(meta.streamsIncluded),
      firstYear: String(years[0].year),
      lastYear: String(years[years.length - 1].year),
      yearCount: String(years.length),
      coveragePct: String(coveragePct),
      peakYear: String(peak.year),
      peakTotal: nf.format(peak.total),
      lowYearA: String(lowA.year),
      lowYearB: String(lowB.year),
      lowTotalA: nf.format(lowA.total),
      lowTotalB: nf.format(lowB.total),
      peakYearsList: listYears(cycle.map((c) => c.year)),
      cycleFirstYear: String(cycleFirst.year),
      cycleLastYear: String(cycleLast.year),
      scopeNote: `Sum of ${meta.streamsIncluded} monitored streams with data in at least ${coveragePct}% of years since ${meta.fromYear}. Not the total Fraser sockeye population.`,
      citation: meta.citation,
    },
    number: {
      peakShare: Math.round((cycleLast.total / cycleFirst.total) * 100),
    },
    claims: { "peaks-regular": regular, "peaks-declining": declining },
  };
}

/**
 * Stop the build when a chapter makes a claim the data does not support.
 * `claims` come from the chapter's MDX meta. The author must then fix the copy or the claim.
 */
export function checkClaims(chapterTitle: string, claims: string[], facts: { claims: Record<string, boolean> }): void {
  for (const claim of claims) {
    if (!(claim in facts.claims)) {
      throw new Error(`Chapter "${chapterTitle}" makes an unknown claim "${claim}". Known claims: ${Object.keys(facts.claims).join(", ")}.`);
    }
    if (!facts.claims[claim]) {
      throw new Error(`Chapter "${chapterTitle}" claims "${claim}", but the data does not support it. Change the copy or remove the claim.`);
    }
  }
}
