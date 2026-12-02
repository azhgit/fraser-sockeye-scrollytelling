import type { ReactNode } from "react";
import { ChapterShell } from "./ChapterShell";

type Props = {
  id: string;
  title: string;
  /** "split": narration beside the visual. "full": visual spans the width under the narration. */
  layout?: "split" | "full";
  /** Pin on desktop while scrolling through the chapter. Narrow screens always stack. */
  pin?: boolean;
  /** Write scroll progress to --p without pinning, on every screen width. */
  scrub?: boolean;
  /** Keep the narration in view on desktop while a tall visual scrolls past. */
  stickyNarration?: boolean;
  /** The narration, as paragraphs. */
  children: ReactNode;
  /** Chart, map, or artwork. Added by later tasks. */
  visual?: ReactNode;
};

/** One chapter of the story. Layout lives here; scroll behavior lives in ChapterShell. */
export function Chapter({
  id,
  title,
  layout = "split",
  pin = false,
  scrub = false,
  stickyNarration = false,
  children,
  visual,
}: Props) {
  const headingId = `${id}-title`;
  return (
    <ChapterShell id={id} headingId={headingId} pin={pin} scrub={scrub}>
      <div
        className={
          "mx-auto w-full max-w-[88rem] grid gap-12 " +
          (layout === "split"
            ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] " +
              (stickyNarration ? "lg:items-start" : "lg:items-center")
            : "")
        }
      >
        <div
          className={
            "max-w-(--measure) " + (stickyNarration ? "lg:sticky lg:top-[26svh]" : "")
          }
        >
          <h2 id={headingId} className="display text-h2 text-ink">
            {title}
          </h2>
          <div className="mt-6 space-y-5 text-ink-muted">{children}</div>
        </div>
        {visual ? <div className="min-w-0">{visual}</div> : null}
      </div>
    </ChapterShell>
  );
}
