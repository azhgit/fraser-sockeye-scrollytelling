"use client";

import { line, scaleLinear } from "d3";
import { useEffect, useRef, useState } from "react";
import { nf } from "@/lib/data";

type Point = { year: number; total: number };

type Props = {
  series: Point[];
  recent: { years: [number, number]; mean: number | null };
  baseline: { years: [number, number]; mean: number | null };
  /** The color of the recent-average mark, from the CU's status. */
  color: string;
  label: string;
};

const MARGIN = { top: 14, right: 12, bottom: 26, left: 44 };
const HEIGHT = 220;

function compact(n: number) {
  if (n === 0) return "0";
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(Math.round(n));
}

/**
 * One CU's yearly estimates, with its long-term average and its recent average drawn as two short level lines.
 * A year with no data leaves a gap in the line. It is never drawn as zero.
 */
export function CuSeriesChart({ series, recent, baseline, color, label }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const first = series[0].year;
  const last = Math.max(series[series.length - 1].year, recent.years[1]);
  const maxTotal = Math.max(...series.map((p) => p.total), recent.mean ?? 0, baseline.mean ?? 0, 1);
  const x = scaleLinear().domain([first, last]).range([0, innerW]);
  const y = scaleLinear().domain([0, maxTotal]).nice(3).range([innerH, 0]);

  // Fill the missing years with null so the line breaks there.
  const byYear = new Map(series.map((p) => [p.year, p.total]));
  const filled = Array.from({ length: last - first + 1 }, (_, i) => ({ year: first + i, total: byYear.get(first + i) ?? null }));
  const path = line<{ year: number; total: number | null }>()
    .defined((d) => d.total !== null)
    .x((d) => x(d.year))
    .y((d) => y(d.total as number))(filled) ?? "";

  const step = (innerW * 20) / (last - first) < 40 ? 40 : 20;
  const xTicks = filled.map((d) => d.year).filter((yr) => (yr - first) % step === 0);

  return (
    <div ref={boxRef} className="w-full">
      <svg width={width} height={HEIGHT} role="img" aria-label={label} className="block overflow-visible">
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {y.ticks(3).map((t) => (
            <g key={t} transform={`translate(0,${y(t)})`}>
              <line x2={innerW} stroke="var(--rule)" strokeWidth={1} />
              <text x={-8} dy="0.32em" textAnchor="end" className="figures" fill="var(--ink-faint)" fontSize={12}>
                {compact(t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} x={x(t)} y={innerH + 18} textAnchor="middle" className="figures" fill="var(--ink-faint)" fontSize={12}>
              {t}
            </text>
          ))}

          <path d={path} fill="none" stroke="var(--mark)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

          {baseline.mean !== null ? (
            <line
              x1={x(baseline.years[0])}
              x2={x(baseline.years[1])}
              y1={y(baseline.mean)}
              y2={y(baseline.mean)}
              stroke="var(--ink)"
              strokeWidth={2}
              strokeLinecap="round"
            />
          ) : null}
          {recent.mean !== null ? (
            <line
              x1={x(recent.years[0])}
              x2={x(recent.years[1])}
              y1={y(recent.mean)}
              y2={y(recent.mean)}
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
            />
          ) : null}
        </g>
      </svg>
      <ul className="figures mt-1 space-y-1 text-small text-ink-muted">
        <li className="flex items-center gap-2">
          <svg width="16" height="4" aria-hidden="true"><line x1="1" x2="15" y1="2" y2="2" stroke="var(--mark)" strokeWidth={2} strokeLinecap="round" /></svg>
          Yearly estimate. A gap means no data that year.
        </li>
        <li className="flex items-center gap-2">
          <svg width="16" height="4" aria-hidden="true"><line x1="1" x2="15" y1="2" y2="2" stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" /></svg>
          {baseline.years[0]}–{baseline.years[1]} average{baseline.mean !== null ? `: ${nf.format(Math.round(baseline.mean))}` : ""}
        </li>
        <li className="flex items-center gap-2">
          <svg width="16" height="4" aria-hidden="true"><line x1="1" x2="15" y1="2" y2="2" stroke={color} strokeWidth={4} strokeLinecap="round" /></svg>
          {recent.years[0]}–{recent.years[1]} average{recent.mean !== null ? `: ${nf.format(Math.round(recent.mean))}` : ": no data"}
        </li>
      </ul>
    </div>
  );
}
