"use client";

import { area, bisector, line, scaleLinear } from "d3";
import { useEffect, useId, useRef, useState } from "react";
import { nf, type YearTotal } from "@/lib/data";

type Props = {
  years: YearTotal[];
  /** One sentence that says what the numbers are, and what they are not. */
  scopeNote: string;
};

const MARGIN = { top: 30, right: 20, bottom: 30, left: 46 };
const DEFAULT_SIZE = { width: 960, height: 440 };
/** The line finishes drawing at this fraction of the pin scroll. The rest is for labels and the wash. */
const DRAW_SPEED = 1.25;

const bisectYear = bisector<YearTotal, number>((d) => d.year).center;

/** 0, 4M, 12M, 250K. One style per axis. */
function compact(n: number) {
  if (n === 0) return "0";
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

/** Fades in once the line has been drawn past `f` (0 to 1 across the x axis). Fully visible when --p is 1. */
const revealAt = (f: number) => ({
  opacity: `clamp(0, calc((var(--p) * ${DRAW_SPEED} - ${f.toFixed(3)}) * 10), 1)`,
});

export function TrendChart({ years, scopeNote }: Props) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { width, height } = size;
  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = Math.max(0, height - MARGIN.top - MARGIN.bottom);

  const first = years[0].year;
  const last = years[years.length - 1].year;
  const maxTotal = Math.max(...years.map((d) => d.total));
  const x = scaleLinear().domain([first, last]).range([0, innerW]);
  const y = scaleLinear().domain([0, maxTotal]).nice(4).range([innerH, 0]);

  const linePath = line<YearTotal>().x((d) => x(d.year)).y((d) => y(d.total))(years) ?? "";
  const areaPath =
    area<YearTotal>().x((d) => x(d.year)).y0(innerH).y1((d) => y(d.total))(years) ?? "";

  const peak = years.reduce((a, b) => (b.total > a.total ? b : a));
  const low = years.reduce((a, b) => (b.total < a.total ? b : a));
  // The line is drawn by path length, not by x, and spikes make the path longer than the x span.
  // Label reveal times use the same measure so a label never appears before the line reaches it.
  const cumulative = [0];
  for (let i = 1; i < years.length; i++) {
    const dx = x(years[i].year) - x(years[i - 1].year);
    const dy = y(years[i].total) - y(years[i - 1].total);
    cumulative.push(cumulative[i - 1] + Math.hypot(dx, dy));
  }
  const pathLength = cumulative[cumulative.length - 1] || 1;
  const frac = (year: number) => cumulative[years.findIndex((d) => d.year === year)] / pathLength;

  const xTicks = years.map((d) => d.year).filter((yr) => yr % 10 === 0);
  const yTicks = y.ticks(4);

  const active = activeIndex === null ? null : years[activeIndex];

  function onPointerMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setActiveIndex(bisectYear(years, x.invert(e.clientX - rect.left)));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const n = years.length;
    const cur = activeIndex ?? n - 1;
    let next: number | null = null;
    if (e.key === "ArrowLeft") next = Math.max(0, cur - 1);
    else if (e.key === "ArrowRight") next = Math.min(n - 1, cur + 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") setActiveIndex(null);
    if (next !== null) {
      e.preventDefault();
      setActiveIndex(next);
    }
  }

  const tipOnLeft = active ? x(active.year) > innerW * 0.6 : false;

  return (
    <figure aria-labelledby={titleId} className="min-w-0">
      <figcaption id={titleId} className="figures mb-3 text-small text-ink-muted">
        Maximum reported fish estimate, by year, {first} to {last}
      </figcaption>

      <div
        ref={boxRef}
        role="group"
        tabIndex={0}
        aria-label={`Line chart, ${first} to ${last}. Use the left and right arrow keys to read each year.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActiveIndex(null)}
        className="relative h-[clamp(18rem,50svh,30rem)] w-full touch-pan-y"
      >
        <svg width={width} height={height} aria-hidden="true" className="absolute inset-0 overflow-visible">
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {yTicks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x2={innerW} stroke="var(--rule)" strokeWidth={1} />
                <text x={-10} dy="0.32em" textAnchor="end" className="figures" fill="var(--ink-faint)" fontSize={12}>
                  {compact(t)}
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text
                key={t}
                x={x(t)}
                y={innerH + 22}
                textAnchor="middle"
                className="figures"
                fill="var(--ink-faint)"
                fontSize={12}
              >
                {t}
              </text>
            ))}

            <path d={areaPath} fill="var(--salmon)" style={{ opacity: `clamp(0, calc((var(--p) * ${DRAW_SPEED} - 0.9) * 1), 0.1)` }} />
            <path
              d={linePath}
              pathLength={1}
              fill="none"
              stroke="var(--salmon)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 1,
                strokeDashoffset: `max(0, calc(1 - var(--p) * ${DRAW_SPEED}))`,
              }}
            />

            {/* Peak: label sits to the left of the dot, in clear space. */}
            <g style={revealAt(frac(peak.year))}>
              <circle cx={x(peak.year)} cy={y(peak.total)} r={5} fill="var(--salmon)" stroke="var(--water-1)" strokeWidth={2} />
              <text x={x(peak.year) - 12} y={y(peak.total)} dy="0.32em" textAnchor="end" fill="var(--ink)" fontSize={13} className="figures">
                {peak.year} peak: {nf.format(peak.total)}
              </text>
            </g>

            {/* Lowest year: a leader line carries the label up to open space. */}
            <g style={revealAt(frac(low.year))}>
              <line x1={x(low.year)} x2={x(low.year)} y1={y(low.total) - 8} y2={innerH * 0.42} stroke="var(--ink-faint)" strokeWidth={1} />
              <circle cx={x(low.year)} cy={y(low.total)} r={5} fill="var(--salmon)" stroke="var(--water-1)" strokeWidth={2} />
              {/* Two short lines, right-aligned beside the leader, so the label never reaches back over the peak. */}
              <text
                x={Math.min(x(low.year) + 14, innerW + MARGIN.right - 2)}
                y={innerH * 0.42 - 6}
                textAnchor="end"
                fill="var(--ink)"
                fontSize={13}
                className="figures"
              >
                <tspan x={Math.min(x(low.year) + 14, innerW + MARGIN.right - 2)} dy="-1.25em">
                  {low.year} low
                </tspan>
                <tspan x={Math.min(x(low.year) + 14, innerW + MARGIN.right - 2)} dy="1.25em">
                  {nf.format(low.total)}
                </tspan>
              </text>
            </g>

            {active ? (
              <g pointerEvents="none">
                <line x1={x(active.year)} x2={x(active.year)} y1={0} y2={innerH} stroke="var(--ink-faint)" strokeWidth={1} />
                <circle cx={x(active.year)} cy={y(active.total)} r={5} fill="var(--salmon)" stroke="var(--water-1)" strokeWidth={2} />
              </g>
            ) : null}

            <rect
              width={innerW}
              height={innerH}
              fill="transparent"
              onPointerMove={onPointerMove}
              onPointerLeave={() => setActiveIndex(null)}
            />
          </g>
        </svg>

        {active ? (
          <div
            className="pointer-events-none absolute z-10 rounded-lg border border-rule bg-water-3 px-3 py-2 shadow-[0_6px_18px_oklch(0.1_0.03_245/0.5)]"
            style={{
              top: MARGIN.top,
              left: MARGIN.left + x(active.year) + (tipOnLeft ? -12 : 12),
              transform: tipOnLeft ? "translateX(-100%)" : undefined,
            }}
          >
            <div className="figures flex items-center gap-2 text-ink">
              <svg width="14" height="4" aria-hidden="true">
                <line x1="0" x2="14" y1="2" y2="2" stroke="var(--salmon)" strokeWidth={2} strokeLinecap="round" />
              </svg>
              <strong className="text-[1.0625rem] font-semibold">{nf.format(active.total)}</strong>
            </div>
            <div className="figures mt-0.5 text-small text-ink-muted">{active.year}</div>
            <div className="figures text-small text-ink-faint">{active.streamCount} streams with data</div>
          </div>
        ) : null}

        <span className="sr-only" aria-live="polite">
          {active ? `${active.year}: ${nf.format(active.total)}, ${active.streamCount} streams with data` : ""}
        </span>
      </div>

      <p className="mt-4 max-w-(--measure) text-small text-ink-faint">{scopeNote}</p>

      <details className="mt-3 text-small text-ink-muted">
        <summary className="w-fit cursor-pointer text-ink-muted underline decoration-ink-faint underline-offset-4 hover:decoration-salmon">
          View data as a table
        </summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-rule" tabIndex={0} role="region" aria-label="Data table">
          <table className="figures w-full border-collapse text-left">
            <caption className="sr-only">Maximum reported fish estimate by year</caption>
            <thead className="sticky top-0 bg-water-3 text-ink">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Year</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Estimate</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Streams with data</th>
              </tr>
            </thead>
            <tbody>
              {years.map((d) => (
                <tr key={d.year} className="border-t border-rule">
                  <th scope="row" className="px-3 py-1.5 font-normal">{d.year}</th>
                  <td className="px-3 py-1.5 text-right">{nf.format(d.total)}</td>
                  <td className="px-3 py-1.5 text-right">{d.streamCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
