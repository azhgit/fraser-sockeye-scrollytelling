"use client";

import { useRef, type ReactNode } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { ScrollTrigger } from "@/lib/gsap";

type Props = {
  id: string;
  headingId: string;
  /** Pin the chapter on desktop while the visitor scrolls through it. */
  pin: boolean;
  /** Write progress to `--p` as the chapter scrolls past, without pinning. Used on every screen width. */
  scrub: boolean;
  children: ReactNode;
};

/**
 * The scrolling part of a chapter. It writes its progress (0 to 1) to the CSS variable `--p`, and charts read it.
 * - `pin`: on desktop the section stays fixed for 1.5 screens of scrolling.
 * - `scrub`: no pinning; progress follows the chapter as it passes through the viewport.
 * Everywhere else, and with reduced motion, `--p` stays at 1 so the full chart shows.
 */
export function ChapterShell({ id, headingId, pin, scrub, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useScrollTimeline(
    ref,
    ({ desktop }) => {
      const el = ref.current;
      if (!el) return;
      const pinned = pin && desktop;
      if (!pinned && !scrub) return;

      el.style.setProperty("--p", "0");
      ScrollTrigger.create(
        pinned
          ? { trigger: el, start: "top top", end: "+=150%", pin: true, onUpdate: (self) => el.style.setProperty("--p", self.progress.toFixed(4)) }
          : { trigger: el, start: "top 60%", end: "center 35%", onUpdate: (self) => el.style.setProperty("--p", self.progress.toFixed(4)) },
      );
      return () => el.style.removeProperty("--p");
    },
    [pin, scrub],
  );

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={headingId}
      className={
        "px-(--gutter) [--p:1] " +
        (pin ? "lg:flex lg:min-h-svh lg:items-center " : "") +
        "py-[clamp(5rem,12vh,10rem)]"
      }
    >
      {children}
    </section>
  );
}
