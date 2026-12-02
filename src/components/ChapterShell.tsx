"use client";

import { useRef, type ReactNode } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { ScrollTrigger } from "@/lib/gsap";

type Props = {
  id: string;
  headingId: string;
  /** Pin the chapter on desktop while the visitor scrolls through it. */
  pin: boolean;
  children: ReactNode;
};

/**
 * The scrolling part of a chapter. When `pin` is on and the screen is desktop width, the section
 * stays fixed for 1.5 screens of scrolling and writes its progress (0 to 1) to the CSS variable
 * `--p`. Charts read `--p`. Everywhere else `--p` stays at 1, so the full chart shows without motion.
 */
export function ChapterShell({ id, headingId, pin, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useScrollTimeline(
    ref,
    ({ desktop }) => {
      const el = ref.current;
      if (!pin || !desktop || !el) return;

      el.style.setProperty("--p", "0");
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "+=150%",
        pin: true,
        onUpdate: (self) => el.style.setProperty("--p", self.progress.toFixed(4)),
      });
      return () => el.style.removeProperty("--p");
    },
    [pin],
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
