import { Chapter } from "@/components/Chapter";
import { CountUp } from "@/components/CountUp";
import { PeakBars } from "@/components/PeakBars";
import { HeroFish } from "@/components/HeroFish";
import { RouteMap } from "@/components/RouteMap";
import { TrendChart } from "@/components/TrendChart";
import { ROUTE_VIEWBOX, routeEnd, routePath } from "@/lib/route";
import { cyclePeaks } from "@/lib/cycle";
import { dataset, lowestYears, nf, peakYear } from "@/lib/data";

/** [2010, 2014, 2018, 2022] -> "2010, 2014, 2018 and 2022" */
function listYears(ys: number[]) {
  return ys.length < 2 ? ys.join("") : `${ys.slice(0, -1).join(", ")} and ${ys[ys.length - 1]}`;
}

export default function Home() {
  const { meta, years } = dataset;
  const first = years[0].year;
  const last = years[years.length - 1].year;
  const [low1, low2] = lowestYears(dataset, 2);
  const peak = peakYear(dataset);
  const totalOf = (year: number) => years.find((d) => d.year === year)!.total;
  const lowYears = [low1.year, low2.year].sort((a, b) => a - b) as [number, number];

  // The four-year rhythm, checked against the data before the page claims it.
  const cycle = cyclePeaks(years, { startYear: peak.year, step: 4 });
  const cycleIsRegular = cycle.length >= 3 && cycle.every((c) => c.isLocalMax);
  const cycleIsDeclining = cycleIsRegular && cycle.every((c, i) => i === 0 || c.total < cycle[i - 1].total);
  const peakShare = Math.round((cycle[cycle.length - 1].total / cycle[0].total) * 100);
  const cycleWindow = years.filter((d) => d.year >= peak.year);
  const scopeNote = `Sum of ${meta.streamsIncluded} monitored streams with data in at least ${Math.round(
    meta.minCoverage * 100,
  )}% of years since ${meta.fromYear}. Not the total Fraser sockeye population.`;

  return (
    <main className="bg-linear-to-b from-water-0 via-water-1 via-35% to-water-3">
      <header className="relative flex min-h-svh flex-col justify-end overflow-hidden px-(--gutter) pb-[clamp(3rem,10vh,7rem)]">
        <HeroFish />
        <div className="relative mx-auto w-full max-w-[88rem]">
          <h1 className="display text-display max-w-[14ch] text-ink">Wild swings, and recent lows</h1>
          <p className="mt-6 max-w-(--measure) text-ink-muted">
            Fraser River sockeye return in a four-year rhythm. This is what {years.length} years of
            monitoring shows.
          </p>
          <div className="mt-10 flex items-center gap-3 text-small text-ink-faint" aria-hidden="true">
            <span className="relative h-10 w-px overflow-hidden bg-rule">
              <span className="scroll-cue-line absolute inset-0 bg-ink-faint" />
            </span>
            Scroll
          </div>
        </div>
      </header>

      <Chapter
        id="journey"
        title="Home is upriver"
        stickyNarration
        visual={<RouteMap d={routePath} end={routeEnd} viewBox={ROUTE_VIEWBOX} />}
      >
        <p>
          Sockeye spend most of their lives in the Pacific. Every few years they swim back up the
          Fraser River to the streams where they hatched.
        </p>
      </Chapter>

      <Chapter
        id="trend"
        layout="full"
        pin
        title={`${years.length} years of counts`}
        visual={<TrendChart years={years} scopeNote={scopeNote} />}
      >
        <p>
          Each point is one year. It adds the largest estimate reported for each of{" "}
          {meta.streamsIncluded} monitored streams, {first} to {last}.
        </p>
      </Chapter>

      <Chapter
        id="low"
        title={cycleIsDeclining ? "Smaller peaks, a deeper low" : "The low point"}
        scrub
        visual={
          <PeakBars
            years={cycleWindow}
            peakYears={cycle.map((c) => c.year)}
            lowYears={lowYears}
            scopeNote={scopeNote}
          />
        }
      >
        {cycleIsRegular ? (
          <p>
            Every fourth year the count peaks: {listYears(cycle.map((c) => c.year))}.
            {cycleIsDeclining ? (
              <>
                {" "}Each peak was smaller than the one before. By {cycle[cycle.length - 1].year} the peak
                was only <CountUp value={peakShare} suffix="%" /> of the {cycle[0].year} peak.
              </>
            ) : null}
          </p>
        ) : (
          <p>
            The count rises and falls from year to year. The highest year was {peak.year}.
          </p>
        )}
        <p>
          The two lowest years in this series were {lowYears[0]} and {lowYears[1]}, at{" "}
          <span className="figures">{nf.format(totalOf(lowYears[0]))}</span> and{" "}
          <span className="figures">{nf.format(totalOf(lowYears[1]))}</span>.
        </p>
      </Chapter>

      <Chapter id="map" title="Where it happened">
        <p>
          Fraser sockeye are managed as conservation units (CUs), groups of fish that are
          genetically distinct and live in different places.
        </p>
      </Chapter>

      <footer className="px-(--gutter) pb-16 pt-[clamp(5rem,12vh,10rem)]">
        <div className="mx-auto max-w-[88rem]">
          <div className="max-w-(--measure)">
            <h2 className="display text-h2 text-ink">About this data</h2>
            <div className="mt-6 space-y-5 text-ink-muted">
              <p>
                Numbers are the sum of {meta.streamsIncluded} monitored streams with data in at least{" "}
                {Math.round(meta.minCoverage * 100)}% of years since {meta.fromYear}. They are not
                the total Fraser sockeye population. The count is the largest estimate reported for
                each stream and year.
              </p>
              <p className="text-small text-ink-faint">{meta.citation}</p>
              <p className="text-small text-ink-faint">
                An independent demo. Not an official product of the Pacific Salmon Foundation.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
