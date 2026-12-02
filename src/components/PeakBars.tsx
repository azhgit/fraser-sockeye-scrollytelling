import { nf, type YearTotal } from "@/lib/data";
import { YearTable } from "./YearTable";

type Props = {
  /** The years to draw, oldest first. */
  years: YearTotal[];
  /** Years drawn in the accent color: the top of each cycle. */
  peakYears: number[];
  /** The years to call out as the lowest, in year order. */
  lowYears: [number, number];
  scopeNote: string;
};

const MAX_BAR = 0.88; // Leaves room above the tallest bar for its label.
const STAGGER = 0.045; // Each bar starts a little after the one to its left.

function compact(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

/**
 * One bar per year. The bars that mark the top of each cycle use the accent; the rest are muted.
 * Bars grow left to right as the CSS variable --p goes from 0 to 1. At --p = 1 (reduced motion, no JS,
 * narrow screens) the finished chart shows. No client JavaScript: hover and focus are CSS.
 */
export function PeakBars({ years, peakYears, lowYears, scopeNote }: Props) {
  const n = years.length;
  const max = Math.max(...years.map((d) => d.total));
  const peakSet = new Set(peakYears);
  const columns = { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` };
  const indexOf = (year: number) => years.findIndex((d) => d.year === year);
  const [lowA, lowB] = [indexOf(lowYears[0]), indexOf(lowYears[1])];
  const first = years[0].year;
  const last = years[n - 1].year;

  return (
    <figure className="min-w-0">
      <figcaption className="figures mb-3 text-small text-ink-muted">
        Maximum reported fish estimate, {first} to {last}
      </figcaption>

      <ul
        className="grid h-[clamp(14rem,36svh,20rem)] items-end gap-[clamp(2px,0.7vw,10px)] border-b border-rule"
        style={columns}
      >
        {years.map((d, i) => {
          const isPeak = peakSet.has(d.year);
          const grow = `clamp(0, calc((var(--p) * 1.3 - ${(i * STAGGER).toFixed(3)}) * 6), 1)`;
          const tipSide = i < 3 ? "left-0" : i > n - 4 ? "right-0" : "left-1/2 -translate-x-1/2";
          return (
            <li
              key={d.year}
              tabIndex={0}
              aria-label={`${d.year}: ${nf.format(d.total)}, ${d.streamCount} streams with data`}
              className="group relative flex h-full flex-col items-center justify-end"
            >
              {isPeak ? (
                <span
                  className="figures mb-1.5 text-small text-ink"
                  style={{ opacity: `clamp(0, calc((var(--p) * 1.3 - ${(i * STAGGER + 0.1).toFixed(3)}) * 8), 1)` }}
                >
                  {compact(d.total)}
                </span>
              ) : null}
              <span
                data-testid="bar"
                className="block w-full max-w-6 rounded-t-[4px] group-hover:brightness-125 group-focus-visible:brightness-125"
                style={{
                  background: isPeak ? "var(--salmon)" : "var(--mark)",
                  minHeight: 2,
                  height: `calc(${((d.total / max) * MAX_BAR * 100).toFixed(2)}% * ${grow})`,
                }}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-lg border border-rule bg-water-3 px-3 py-2 group-hover:block group-focus-visible:block ${tipSide}`}
              >
                <strong className="figures block text-[1.0625rem] font-semibold text-ink">{nf.format(d.total)}</strong>
                <span className="figures block text-small text-ink-muted">{d.year}</span>
                <span className="figures block text-small text-ink-faint">{d.streamCount} streams with data</span>
              </span>
            </li>
          );
        })}
      </ul>

      {/* Year labels only where they carry meaning: the top of each cycle. */}
      <div className="mt-2 grid gap-[clamp(2px,0.7vw,10px)]" style={columns} aria-hidden="true">
        {years.map((d, i) =>
          peakSet.has(d.year) ? (
            <span key={d.year} className="figures justify-self-center text-small text-ink-faint" style={{ gridColumn: i + 1 }}>
              {d.year}
            </span>
          ) : null,
        )}
      </div>

      <div className="mt-1 grid gap-[clamp(2px,0.7vw,10px)]" style={columns} aria-hidden="true">
        <div className="h-2 border-x border-b border-ink-faint" style={{ gridColumn: `${lowA + 1} / ${lowB + 2}` }} />
        <p
          className="figures mt-1.5 text-center text-small text-ink-muted"
          style={{ gridColumn: `${Math.max(1, lowA - 1)} / ${Math.min(n + 1, lowB + 4)}`, gridRow: 2 }}
        >
          {lowYears[0]} and {lowYears[1]}: the two lowest years
        </p>
      </div>

      <p className="mt-4 max-w-(--measure) text-small text-ink-faint">{scopeNote}</p>
      <YearTable years={years} caption="Maximum reported fish estimate by year" />
    </figure>
  );
}
