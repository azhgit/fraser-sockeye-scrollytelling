"use client";

import { useRef, useState } from "react";

/** The rows ordered by year, newest first or oldest first. The input is not changed. */
export function sortByYear<T extends { year: number }>(rows: T[], newestFirst: boolean): T[] {
  return [...rows].sort((a, b) => (newestFirst ? b.year - a.year : a.year - b.year));
}

/**
 * The order of a table of years. It starts with the newest year at the top, because that is the one people look for.
 * `scrollRef` goes on the table's scrolling box, so the table jumps back to the top when the order flips.
 */
export function useYearOrder() {
  const [newestFirst, setNewestFirst] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toggle = () => {
    setNewestFirst((v) => !v);
    scrollRef.current?.scrollTo({ top: 0 });
  };
  return { newestFirst, toggle, scrollRef };
}

/** One line above a table that says which way it is ordered and how to change that. */
export function YearOrderHint({ newestFirst }: { newestFirst: boolean }) {
  return (
    <p className="mt-3 text-small text-ink-faint" aria-live="polite">
      {newestFirst ? "Newest year first." : "Oldest year first."} Select &ldquo;Year&rdquo; in the table to reverse the order.
    </p>
  );
}

/** The "Year" column heading. It is a button: selecting it flips the order. */
export function YearHeader({ newestFirst, onToggle }: { newestFirst: boolean; onToggle: () => void }) {
  return (
    <th scope="col" aria-sort={newestFirst ? "descending" : "ascending"} className="px-3 py-2 font-medium">
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex items-center gap-1.5 rounded underline decoration-ink-faint underline-offset-4 hover:decoration-salmon"
      >
        Year
        <svg
          aria-hidden="true"
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={newestFirst ? "" : "rotate-180"}
        >
          <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" />
        </svg>
        <span className="sr-only">{newestFirst ? ", newest first. Select to show the oldest first." : ", oldest first. Select to show the newest first."}</span>
      </button>
    </th>
  );
}
