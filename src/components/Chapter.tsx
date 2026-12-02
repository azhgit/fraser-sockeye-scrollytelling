import type { ReactNode } from "react";
import { ChapterShell } from "./ChapterShell";

type Props = {
  id: string;
  title: string;
  /** "split": narration beside the visual. "full": visual spans the width under the narration. */
  layout?: "split" | "full";
  /** Play the chapter's animation once, by itself, when it comes into view. */
  autoplay?: boolean;
  /** Write scroll progress to --p as the chapter passes through the viewport. */
  scrub?: boolean;
  /** Where the words sit beside the visual on a wide screen: in the middle of the row, or at its top. */
  align?: "center" | "start";
  /** The narration, as paragraphs. */
  children: ReactNode;
  /** Chart, map, or artwork. */
  visual?: ReactNode;
};

/** One chapter of the story. Layout lives here; animation timing lives in ChapterShell. */
export function Chapter({ id, title, layout = "split", autoplay = false, scrub = false, align = "center", children, visual }: Props) {
  const headingId = `${id}-title`;
  return (
    <ChapterShell id={id} headingId={headingId} autoplay={autoplay} scrub={scrub}>
      <div
        className={
          "mx-auto w-full max-w-[88rem] grid gap-12 " +
          (layout === "split"
            ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] " + (align === "start" ? "lg:items-start" : "lg:items-center")
            : "")
        }
      >
        <div className={"max-w-(--measure) " + (align === "start" ? "lg:pt-8" : "")}>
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
