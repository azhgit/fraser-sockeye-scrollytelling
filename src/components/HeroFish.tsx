import { Salmon } from "./Salmon";

/**
 * The fish in the first viewport. It swims in from the left and settles; then it drifts and its tail wags.
 * All motion is CSS (see globals.css), so it plays on first paint with no flash and switches off
 * for visitors who ask for reduced motion. Decorative, so hidden from assistive technology.
 */
export function HeroFish() {
  return (
    <div
      aria-hidden="true"
      className="fish-swim pointer-events-none absolute left-[clamp(1.25rem,9vw,9rem)] top-[24svh] w-[clamp(14rem,30vw,27rem)]"
    >
      <svg viewBox="0 0 200 80" className="fish-bob block w-full overflow-visible">
        <Salmon />
      </svg>
    </div>
  );
}
