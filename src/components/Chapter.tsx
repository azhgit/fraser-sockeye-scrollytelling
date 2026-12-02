import type { ReactNode } from "react";

type Props = {
  id: string;
  title: string;
  /** "split": narration beside the visual. "full": visual spans the width under the narration. */
  layout?: "split" | "full";
  /** The narration, as paragraphs. */
  children: ReactNode;
  /** Chart, map, or artwork. Added by later tasks. */
  visual?: ReactNode;
};

/**
 * One chapter of the story. Desktop pinning is added later with ScrollTrigger;
 * on narrow screens chapters always stack.
 */
export function Chapter({ id, title, layout = "split", children, visual }: Props) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="px-(--gutter) py-[clamp(5rem,12vh,10rem)]"
    >
      <div
        className={
          layout === "split"
            ? "mx-auto grid max-w-[88rem] gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center"
            : "mx-auto grid max-w-[88rem] gap-12"
        }
      >
        <div className="max-w-(--measure)">
          <h2 id={headingId} className="display text-h2 text-ink">
            {title}
          </h2>
          <div className="mt-6 space-y-5 text-ink-muted">{children}</div>
        </div>
        {visual ? <div className="min-w-0">{visual}</div> : null}
      </div>
    </section>
  );
}
