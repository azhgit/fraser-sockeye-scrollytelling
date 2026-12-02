"use client";

import { useRef } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { ScrollTrigger } from "@/lib/gsap";
import { Salmon } from "./Salmon";

type Props = {
  /** SVG path data, drawn from the ocean (bottom) to the spawning grounds (top). */
  d: string;
  /** Where the route ends, and the angle the fish faces there. */
  end: { x: number; y: number; angle: number };
  viewBox: { width: number; height: number };
};

const FISH_SCALE = 0.4;

/** Transform that puts the fish at (x, y), facing `angle` degrees. A fish heading left is flipped so its back stays up. */
function fishTransform(x: number, y: number, angle: number) {
  const flip = Math.cos((angle * Math.PI) / 180) < 0 ? -1 : 1;
  return `translate(${x} ${y}) rotate(${angle}) scale(${FISH_SCALE} ${FISH_SCALE * flip}) translate(-100 -40)`;
}

/** Where on the screen the fish should be when it starts and when it finishes, as a share of the screen height. */
const START_AT = 0.9;
const END_AT = 0.14;

/**
 * A winding river route. The fish swims as the visitor scrolls: the line is drawn and the fish moves along it,
 * and scrolling back swims it back. Nothing holds the page still. The route fits on one screen, and the scroll
 * range is chosen so the fish is on screen for the whole swim, from the ocean to the spawning grounds.
 * The server renders the finished state (full line, fish at the end), which is also what reduced-motion
 * and no-JS visitors see.
 */
export function RouteMap({ d, end, viewBox }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const fishRef = useRef<SVGGElement>(null);
  const endPose = fishTransform(end.x, end.y, end.angle);

  useScrollTimeline(wrapRef, () => {
    const path = lineRef.current;
    const fish = fishRef.current;
    if (!path || !fish) return;

    const total = path.getTotalLength();
    path.style.strokeDasharray = `${total}`;

    const place = (progress: number) => {
      const len = progress * total;
      path.style.strokeDashoffset = `${total - len}`;
      const a = path.getPointAtLength(Math.max(0, Math.min(len, total - 2)));
      const b = path.getPointAtLength(Math.max(2, Math.min(len + 2, total)));
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const at = path.getPointAtLength(len);
      fish.setAttribute("transform", fishTransform(at.x, at.y, angle));
    };

    place(0);

    // Where a point of the route is on screen, measured from the top of the figure. This does not change as the page scrolls.
    const svg = path.ownerSVGElement!;
    const offsetFromFigureTop = (at: DOMPoint) => {
      const p = svg.createSVGPoint();
      p.x = at.x;
      p.y = at.y;
      return p.matrixTransform(svg.getScreenCTM()!).y - wrapRef.current!.getBoundingClientRect().top;
    };
    // Start swimming when the fish at the ocean is near the bottom of the screen. Finish when the fish at the
    // spawning grounds is near the top. The figure's top edge is at that height on screen at those two moments.
    const startTop = () => START_AT * window.innerHeight - offsetFromFigureTop(path.getPointAtLength(0));
    const endTop = () =>
      Math.min(END_AT * window.innerHeight - offsetFromFigureTop(path.getPointAtLength(total)), startTop() - 120);

    const trigger = ScrollTrigger.create({
      trigger: wrapRef.current,
      start: () => `top ${startTop()}px`,
      end: () => `top ${endTop()}px`,
      invalidateOnRefresh: true,
      onUpdate: (self) => place(self.progress),
    });

    return () => {
      trigger.kill();
      path.style.strokeDasharray = "";
      path.style.strokeDashoffset = "";
      fish.setAttribute("transform", endPose);
    };
  });

  return (
    <figure ref={wrapRef} className="mx-auto w-full max-w-[38rem]">
      <svg
        viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
        role="img"
        aria-label="A schematic route that winds from the Pacific Ocean at the bottom, up the Fraser River, then right to the spawning grounds."
        className="mx-auto block h-auto max-h-[72svh] w-full overflow-visible"
      >
        <path d={d} fill="none" stroke="var(--ink-faint)" strokeOpacity={0.35} strokeWidth={1.5} strokeLinecap="round" />
        <path
          ref={lineRef}
          d={d}
          fill="none"
          stroke="var(--salmon)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g ref={fishRef} transform={endPose}>
          <Salmon />
        </g>
        <g className="figures" fill="var(--ink-muted)" fontSize={14}>
          <text x={260} y={504} textAnchor="middle">Pacific Ocean</text>
          <text x={408} y={304}>Fraser River</text>
          <text x={520} y={40} textAnchor="middle">Spawning grounds</text>
        </g>
      </svg>
      <figcaption className="mt-3 text-small text-ink-faint">Schematic route, not to scale.</figcaption>
    </figure>
  );
}
