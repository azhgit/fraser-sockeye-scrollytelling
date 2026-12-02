"use client";

import type { CuDataset } from "@/lib/cuData";
import { percent, STATUS } from "./status";

type Unit = CuDataset["units"][number];

type Props = {
  units: Unit[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/** Lowest ratio first, and the units with no comparison last. */
export const byRatio = (a: Unit, b: Unit) => (a.ratio ?? Infinity) - (b.ratio ?? Infinity);

/**
 * Every CU as a button. This does what clicking a circle does, and it is how a keyboard or screen reader user picks
 * a unit, since the map canvas cannot be operated that way. It also works when the map cannot load.
 */
export function CuList({ units, selectedId, onSelect }: Props) {
  return (
    <ul className="divide-y divide-rule rounded-lg border border-rule">
      {[...units].sort(byRatio).map((u) => {
        const status = STATUS[u.status];
        const selected = u.cuId === selectedId;
        return (
          <li key={u.cuId}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(u.cuId)}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-water-2 ${selected ? "bg-water-2" : ""}`}
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full"
                style={u.status === "unknown" ? { border: `2px solid ${status.color}` } : { background: status.color }}
              />
              <span className="min-w-0 flex-1 text-small text-ink">{u.cuName}</span>
              <span className="figures shrink-0 text-small text-ink-faint">
                {u.streamCount} {u.streamCount === 1 ? "stream" : "streams"}
                {u.ratio !== null ? ` · ${percent(u.ratio)}` : ""}
              </span>
              <span className="sr-only">{status.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
