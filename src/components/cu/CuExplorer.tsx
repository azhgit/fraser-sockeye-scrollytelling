"use client";

import { useState } from "react";
import type { CuDataset } from "@/lib/cuData";
import { CuList } from "./CuList";
import { CuMapLoader } from "./CuMapLoader";
import { CuPanel } from "./CuPanel";
import { STATUS } from "./status";

type Props = {
  units: CuDataset["units"];
  meta: CuDataset["meta"];
  /** Ids of the CUs that have a boundary shape. */
  boundaryIds: string[];
  /** One or two sentences that say what a circle is. */
  caption: string;
};

const ORDER = ["low", "mid", "high", "unknown"] as const;

/**
 * The map chapter's visual: a legend, the map, the selected CU, and the list of every CU.
 * It opens on the CU with the most streams, because that is the best-supported one.
 */
export function CuExplorer({ units, meta, boundaryIds, caption }: Props) {
  const [selectedId, setSelectedId] = useState<string>(
    () => [...units].sort((a, b) => b.streamCount - a.streamCount)[0].cuId,
  );
  const selected = units.find((u) => u.cuId === selectedId) ?? units[0];
  const counts = ORDER.map((s) => [s, units.filter((u) => u.status === s).length] as const);
  const streams = units.map((u) => u.streamCount);

  return (
    <div className="min-w-0 space-y-5">
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-small text-ink-muted" aria-label="Legend">
        {counts.map(([status, n]) => (
          <li key={status} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full"
              style={status === "unknown" ? { border: `2px solid ${STATUS[status].color}` } : { background: STATUS[status].color }}
            />
            <span>
              {STATUS[status].short} <span className="figures text-ink-faint">({n})</span>
            </span>
          </li>
        ))}
        <li className="text-ink-faint">
          Circle size: monitored streams, {Math.min(...streams)} to {Math.max(...streams)}
        </li>
      </ul>

      <CuMapLoader units={units} selectedId={selected.cuId} onSelect={(id) => id && setSelectedId(id)} />

      <p className="max-w-(--measure) text-small text-ink-faint">{caption}</p>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <CuPanel unit={selected} meta={meta} hasBoundary={boundaryIds.includes(selected.cuId)} />
        <div className="min-w-0">
          <h3 className="mb-3 text-small font-medium text-ink">All conservation units</h3>
          <CuList units={units} selectedId={selected.cuId} onSelect={setSelectedId} />
        </div>
      </div>
    </div>
  );
}
