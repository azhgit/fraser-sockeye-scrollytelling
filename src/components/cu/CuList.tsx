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
              className={
                "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors " +
                (selected
                  ? "bg-ink/12 text-ink ring-2 ring-inset ring-ink/70"
                  : "text-ink-muted hover:bg-water-2 hover:text-ink")
              }
            >
              <span
                aria-hidden="true"
                className={"size-3 shrink-0 rounded-full " + (selected ? "outline-2 outline-offset-2 outline-ink" : "")}
                style={u.status === "unknown" ? { border: `2px solid ${status.color}` } : { background: status.color }}
              />
              <span className={"min-w-0 flex-1 text-small " + (selected ? "font-semibold" : "")}>{u.cuName}</span>
              <span className="figures shrink-0 text-small text-ink-faint">
                {u.streamCount} {u.streamCount === 1 ? "stream" : "streams"}
                {u.ratio !== null ? ` \u00b7 ${percent(u.ratio)}` : ""}
              </span>
              {/* A tick on the chosen row, so the choice does not rest on color or shade alone. Its space is always kept. */}
              <span aria-hidden="true" className="size-4 shrink-0">
                {selected ? (
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 8.5 6.5 12 13 4.5" />
                  </svg>
                ) : null}
              </span>
              <span className="sr-only">{status.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
