"use client";

import { nf } from "@/lib/data";
import type { CuDataset } from "@/lib/cuData";
import { sortByYear, useYearOrder, YearHeader, YearOrderHint } from "../YearOrder";
import { CuSeriesChart } from "./CuSeriesChart";
import { percent, STATUS } from "./status";

type Unit = CuDataset["units"][number];

type Props = {
  unit: Unit;
  meta: CuDataset["meta"];
  hasBoundary: boolean;
};

/** What the visitor has selected: the CU's name, how it compares with its past, how thin the sample is, and its series. */
export function CuPanel({ unit, meta, hasBoundary }: Props) {
  const status = STATUS[unit.status];
  const { newestFirst, toggle, scrollRef } = useYearOrder();
  const [r0, r1] = meta.recent;
  const [b0, b1] = meta.baseline;
  const first = unit.series[0].year;
  const last = unit.series[unit.series.length - 1].year;
  const summary =
    unit.recent !== null && unit.ratio !== null
      ? `Yearly estimates for ${unit.cuName}, ${first} to ${last}. The ${r0} to ${r1} average is ${nf.format(Math.round(unit.recent))}, which is ${percent(unit.ratio)} of the ${b0} to ${b1} average.`
      : `Yearly estimates for ${unit.cuName}, ${first} to ${last}. There is no data in ${r0} to ${r1}.`;

  return (
    <section aria-labelledby="cu-panel-title" aria-live="polite" className="min-w-0">
      <h3 id="cu-panel-title" className="display text-[1.625rem] leading-tight text-ink">
        {unit.cuName}
      </h3>

      <p className="mt-3 flex items-start gap-2.5 text-ink">
        <span
          aria-hidden="true"
          className="mt-[0.45em] size-3 shrink-0 rounded-full"
          style={
            unit.status === "unknown"
              ? { border: `2px solid ${status.color}` }
              : { background: status.color }
          }
        />
        <span>
          {status.label}
          {unit.ratio !== null ? <span className="figures text-ink-muted"> ({percent(unit.ratio)})</span> : null}
        </span>
      </p>

      <p className="mt-3 text-small text-ink-muted">
        Based on {unit.streamCount} monitored {unit.streamCount === 1 ? "stream" : "streams"}.
        {unit.streamCount === 1 ? " The numbers describe that stream, not the whole conservation unit." : ""}
        {hasBoundary ? "" : " The Fisheries and Oceans Canada boundary data has no outline for this unit, so it is shown as a circle only."}
      </p>

      <div className="mt-5">
        <CuSeriesChart
          series={unit.series}
          recent={{ years: meta.recent, mean: unit.recent }}
          baseline={{ years: meta.baseline, mean: unit.baseline }}
          color={status.color}
          label={summary}
        />
      </div>

      <details className="mt-4 text-small text-ink-muted">
        <summary className="w-fit cursor-pointer underline decoration-ink-faint underline-offset-4 hover:decoration-salmon">
          View {unit.cuName} as a table
        </summary>
        <YearOrderHint newestFirst={newestFirst} />
        <div ref={scrollRef} className="mt-2 max-h-60 overflow-auto rounded-lg border border-rule" tabIndex={0} role="region" aria-label={`${unit.cuName} data table`}>
          <table className="figures w-full border-collapse text-left">
            <caption className="sr-only">Yearly estimates for {unit.cuName}. Years with no data are not listed.</caption>
            <thead className="sticky top-0 bg-water-3 text-ink">
              <tr>
                <YearHeader newestFirst={newestFirst} onToggle={toggle} />
                <th scope="col" className="px-3 py-2 text-right font-medium">Estimate</th>
              </tr>
            </thead>
            <tbody>
              {sortByYear(unit.series, newestFirst).map((p) => (
                <tr key={p.year} className="border-t border-rule">
                  <th scope="row" className="px-3 py-1.5 font-normal">{p.year}</th>
                  <td className="px-3 py-1.5 text-right">{nf.format(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
