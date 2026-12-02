"use client";

import { useState, type AnimationEvent } from "react";
import { Salmon } from "./Salmon";

/**
 * The fish in the first viewport. It swims in from the left, rolling up and down as if in a current, and the roll
 * dies out as it settles. After that it drifts and its tail wags. Once it has settled, a click (or Enter or Space)
 * sends it up and down once more, as if a current caught it.
 * All motion is CSS (see globals.css), so it plays on first paint with no flash and switches off
 * for visitors who ask for reduced motion. Until it has settled, and always with reduced motion, it is a plain
 * decoration: hidden from assistive technology and not clickable.
 */
export function HeroFish() {
  const [settled, setSettled] = useState(false);
  const [nudging, setNudging] = useState(false);

  // Animation events bubble up from the layers below, so each handler checks which animation ended.
  const onAnimationEnd = (e: AnimationEvent) => {
    if (e.animationName === "swim-wave") setSettled(true);
    if (e.animationName === "nudge") setNudging(false);
  };

  return (
    <button
      type="button"
      disabled={!settled}
      aria-hidden={!settled}
      aria-label="Salmon. Select to make it swim up and down in the current."
      onClick={() => setNudging(true)}
      onAnimationEnd={onAnimationEnd}
      className="fish-swim absolute left-[clamp(1.25rem,9vw,9rem)] top-[24svh] w-[clamp(14rem,30vw,27rem)] rounded-lg enabled:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-salmon"
    >
      <span className="fish-wave block">
        <span className="fish-nudge block" data-nudging={nudging}>
          <svg viewBox="0 0 200 80" aria-hidden="true" className="fish-bob block w-full overflow-visible">
            <Salmon />
          </svg>
        </span>
      </span>
    </button>
  );
}
