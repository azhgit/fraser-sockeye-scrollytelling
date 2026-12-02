"use client";

import { useGSAP } from "@gsap/react";
import type { RefObject } from "react";
import { gsap } from "@/lib/gsap";

export type ScrollContext = {
  /** True at 1024px and wider. Pinning is only used here; narrow screens stack. */
  desktop: boolean;
};

/**
 * Run scroll animations inside `scope`.
 *
 * - Skips `build` entirely when the visitor prefers reduced motion, so the page stays static.
 * - Tells `build` whether it is on a desktop-width screen.
 * - Reverts every tween and ScrollTrigger created in `build` when the component unmounts
 *   or the media conditions change.
 */
export function useScrollTimeline(
  scope: RefObject<HTMLElement | null>,
  build: (ctx: ScrollContext) => void | (() => void),
  dependencies: unknown[] = [],
) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          desktop: "(min-width: 1024px)",
        },
        (context) => {
          const { motion, desktop } = context.conditions ?? {};
          if (!motion) return;
          return build({ desktop: Boolean(desktop) });
        },
      );
      return () => mm.revert();
    },
    { scope, dependencies },
  );
}
