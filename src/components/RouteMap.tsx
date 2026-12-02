"use client";

import { useRef } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { ScrollTrigger } from "@/lib/gsap";
import { Salmon } from "./Salmon";

type Props = {
  /** SVG path data, drawn from the ocean (bottom) to the spawning grounds (top). */
  d: string;
  end: { x: number; y: number };
  viewBox: { width: number; height: number };
};

const FISH_SCALE = 0.4;

/** Transform that puts the fish at (x, y), facing `angle` degrees. A fish heading left is flipped so its back stays up. */
function fishTransform(x: number, y: number, angle: number) {
  const flip = Math.cos((angle * Math.PI) / 180) < 0 ? -1 : 1;
  return `translate(${x} ${y}) rotate(${angle}) scale(${FISH_SCALE} ${FISH_SCALE * flip}) translate(-100 -40)`;
}

/**
 * A winding river route. As the visitor scrolls past, the line is drawn and the fish swims along it.
 * The server renders the finished state (full line, fish at the end), which is also what reduced-motion
 * and no-JS visitors see. With motion, the scroll takes over.
 */
export function RouteMap({ d, end, viewBox }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const fishRef = useRef<SVGGElement>(null);
  const endPose = fishTransform(end.x, end.y, -90);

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
    const trigger = ScrollTrigger.create({
      trigger: wrapRef.current,
      start: "top 70%",
      end: "bottom 45%",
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
    <figure ref={wrapRef} className="mx-auto w-full max-w-[30rem]">
      <svg
        viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
        role="img"
        aria-label="A schematic route that winds from the Pacific Ocean at the bottom, up the Fraser River, to the spawning grounds at the top."
        className="block h-auto w-full overflow-visible"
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
          <text x={240} y={1078} textAnchor="middle">Pacific Ocean</text>
          <text x={186} y={636}>Fraser River</text>
          <text x={318} y={46}>Spawning grounds</text>
        </g>
      </svg>
      <figcaption className="mt-3 text-small text-ink-faint">Schematic route, not to scale.</figcaption>
    </figure>
  );
}
