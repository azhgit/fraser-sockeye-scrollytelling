import { nf, type YearTotal } from "@/lib/data";

/** The table twin of a chart: every value the chart shows, readable without sight or a pointer. */
export function YearTable({ years, caption }: { years: YearTotal[]; caption: string }) {
  return (
    <details className="mt-3 text-small text-ink-muted">
      <summary className="w-fit cursor-pointer text-ink-muted underline decoration-ink-faint underline-offset-4 hover:decoration-salmon">
        View data as a table
      </summary>
      <div
        className="mt-3 max-h-72 overflow-auto rounded-lg border border-rule"
        tabIndex={0}
        role="region"
        aria-label="Data table"
      >
        <table className="figures w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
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
  );
}
