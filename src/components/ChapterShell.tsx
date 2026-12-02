"use client";

import { useRef, type ReactNode } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** How long a chapter that plays by itself takes to run from 0 to 1, in seconds. */
const PLAY_SECONDS = 4;

type Props = {
  id: string;
  headingId: string;
  /** Play once by itself, from 0 to 1, when the chapter comes into view. The visitor does not have to scroll for it. */
  autoplay: boolean;
  /** Write progress to `--p` as the chapter scrolls through the viewport. */
  scrub: boolean;
  children: ReactNode;
};

/**
 * The animated part of a chapter. It writes a number from 0 to 1 to the CSS variable `--p`, and charts read it.
 * - `autoplay`: runs 0 to 1 once, by time, when the chapter comes into view. Nothing holds the page still.
 * - `scrub`: 0 to 1 follows the chapter as it passes through the viewport.
 * With reduced motion, `--p` is never touched and stays at its CSS default of 1, so the finished chart shows.
 */
export function ChapterShell({ id, headingId, autoplay, scrub, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useScrollTimeline(
    ref,
    () => {
      const el = ref.current;
      if (!el || (!autoplay && !scrub)) return;
      const write = (p: number) => el.style.setProperty("--p", p.toFixed(4));
      write(0);

      if (autoplay) {
        const state = { p: 0 };
        let tween: gsap.core.Tween | undefined;
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          once: true,
          onEnter: () => {
            tween = gsap.to(state, { p: 1, duration: PLAY_SECONDS, ease: "power1.inOut", onUpdate: () => write(state.p) });
          },
        });
        return () => {
          trigger.kill();
          tween?.kill();
          el.style.removeProperty("--p");
        };
      }

      const trigger = ScrollTrigger.create({
        trigger: el,
        start: "top 60%",
        end: "center 35%",
        onUpdate: (self) => write(self.progress),
      });
      return () => {
        trigger.kill();
        el.style.removeProperty("--p");
      };
    },
    [autoplay, scrub],
  );

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={headingId}
      className="px-(--gutter) py-[clamp(5rem,12vh,10rem)] [--p:1]"
    >
      {children}
    </section>
  );
}
