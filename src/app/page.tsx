import type { ReactNode } from "react";
import { Chapter } from "@/components/Chapter";
import { HeroFish } from "@/components/HeroFish";
import { CuExplorer } from "@/components/cu/CuExplorer";
import { PeakBars } from "@/components/PeakBars";
import { RouteMap } from "@/components/RouteMap";
import { TrendChart } from "@/components/TrendChart";
import { loadAbout, loadChapters, loadHero, type VisualKey } from "@/lib/content";
import { boundaryIds } from "@/lib/boundaries";
import { cuDataset } from "@/lib/cuData";
import { dataset } from "@/lib/data";
import { cycleOf } from "@/lib/facts";
import { ROUTE_VIEWBOX, routeEnd, routePath } from "@/lib/route";
import { facts } from "@/lib/siteFacts";

/**
 * The page only assembles. The words live in content/*.mdx, every number comes from the data through `facts`,
 * and a chapter that claims something the data does not support stops the build.
 */
export default function Home() {
  const hero = loadHero(facts);
  const chapters = loadChapters(facts);
  const about = loadAbout(facts);

  const { years } = dataset;
  const cycleYears = cycleOf(dataset).map((c) => c.year);
  const lowYears: [number, number] = [Number(facts.text.lowYearA), Number(facts.text.lowYearB)];

  // Visuals are code. Content names one with `visual: "..."`.
  const visuals: Record<VisualKey, ReactNode> = {
    route: <RouteMap d={routePath} end={routeEnd} viewBox={ROUTE_VIEWBOX} />,
    trend: <TrendChart years={years} scopeNote={facts.text.scopeNote} />,
    peaks: (
      <PeakBars
        years={years.filter((d) => d.year >= cycleYears[0])}
        peakYears={cycleYears}
        lowYears={lowYears}
        scopeNote={facts.text.scopeNote}
      />
    ),
    cu: (
      <CuExplorer
        units={cuDataset.units}
        meta={cuDataset.meta}
        boundaryIds={boundaryIds()}
        caption={`Each circle is one conservation unit, placed at the average position of its monitored streams. A unit's numbers come from streams with data in at least ${facts.text.coveragePct}% of years since ${facts.text.firstYear}.`}
      />
    ),
  };

  return (
    <main className="bg-linear-to-b from-water-0 via-water-1 via-35% to-water-3">
      <header className="relative flex min-h-svh flex-col justify-end overflow-hidden px-(--gutter) pb-[clamp(3rem,10vh,7rem)]">
        <HeroFish />
        <div className="relative mx-auto w-full max-w-[88rem]">
          <h1 className="display text-display max-w-[14ch] text-ink">{hero.meta.title}</h1>
          <div className="mt-6 max-w-(--measure) text-ink-muted">
            <hero.Body />
          </div>
          <div className="mt-10 flex items-center gap-3 text-small text-ink-faint" aria-hidden="true">
            <span className="relative h-10 w-px overflow-hidden bg-rule">
              <span className="scroll-cue-line absolute inset-0 bg-ink-faint" />
            </span>
            Scroll
          </div>
        </div>
      </header>

      {chapters.map(({ meta, Body }) => (
        <Chapter
          key={meta.id}
          id={meta.id}
          title={meta.title}
          layout={meta.layout}
          pin={meta.pin}
          scrub={meta.scrub}
          stickyNarration={meta.stickyNarration}
          visual={meta.visual ? visuals[meta.visual] : undefined}
        >
          <Body />
        </Chapter>
      ))}

      <footer className="px-(--gutter) pb-16 pt-[clamp(5rem,12vh,10rem)]">
        <div className="mx-auto max-w-[88rem]">
          <div className="max-w-(--measure)">
            <h2 className="display text-h2 text-ink">{about.meta.title}</h2>
            <div className="mt-6 space-y-5 text-ink-muted">
              <about.Body />
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
