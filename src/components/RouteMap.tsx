"use client";

import { useRef } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { gsap, ScrollTrigger } from "@/lib/gsap";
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

/** How long the swim takes, in seconds. */
const SWIM_SECONDS = 6;

/**
 * A winding river route. When it comes into view, the line is drawn and the fish swims along it, once, by itself,
 * from the ocean at the bottom left to the spawning grounds at the top right. Nothing holds the page still while
 * it plays, and the whole route fits on one screen.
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
    const state = { p: 0 };
    let swim: gsap.core.Tween | undefined;
    const trigger = ScrollTrigger.create({
      trigger: wrapRef.current,
      start: "top 70%",
      once: true,
      onEnter: () => {
        swim = gsap.to(state, { p: 1, duration: SWIM_SECONDS, ease: "power1.inOut", onUpdate: () => place(state.p) });
      },
    });

    return () => {
      trigger.kill();
      swim?.kill();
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
          <text x={50} y={504} textAnchor="middle">Pacific Ocean</text>
          <text x={348} y={294}>Fraser River</text>
          <text x={520} y={40} textAnchor="middle">Spawning grounds</text>
        </g>
      </svg>
      <figcaption className="mt-3 text-small text-ink-faint">Schematic route, not to scale.</figcaption>
    </figure>
  );
}
