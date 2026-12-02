"use client";

import { useRef } from "react";
import { useScrollTimeline } from "@/hooks/useScrollTimeline";
import { gsap } from "@/lib/gsap";

type Props = { value: number; suffix?: string };

/**
 * A number that counts up from 0 once, when it scrolls into view.
 * The finished value is in the markup, so reduced motion, no JS, and screen readers all get it.
 * The counting text is hidden from assistive technology so it never reads out 3, 9, 17...
 */
export function CountUp({ value, suffix = "" }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useScrollTimeline(ref, () => {
    const el = ref.current;
    if (!el) return;
    const state = { v: 0 };
    el.textContent = `0${suffix}`;
    const tween = gsap.to(state, {
      v: value,
      duration: 1.6,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = `${Math.round(state.v)}${suffix}`;
      },
      scrollTrigger: { trigger: el, start: "top 85%", once: true },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      el.textContent = `${value}${suffix}`;
    };
  });

  return (
    <span className="figures">
      <span ref={ref} aria-hidden="true">
        {value}
        {suffix}
      </span>
      <span className="sr-only">
        {value}
        {suffix}
      </span>
    </span>
  );
}
