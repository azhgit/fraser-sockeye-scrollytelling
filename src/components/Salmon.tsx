/**
 * A sockeye drawn as exact geometry, facing right, in a 200 x 80 box.
 * Put it inside an <svg>. The tail is its own group (class "fish-tail") so it can wag around x=34, y=40.
 * Colors come from tokens: the body is the accent, the details are the deepest water.
 * The body is about four times as long as it is deep, like a fish built for a long swim.
 */
export function Salmon() {
  return (
    <g>
      <g className="fish-tail">
        <path d="M 36 37 L 3 19 Q 14 40 3 61 L 36 43 Z" fill="var(--salmon)" />
      </g>
      {/* Dorsal and anal fins sit behind the body. */}
      <path d="M 122 23 L 102 8 L 82 24 Z" fill="var(--salmon)" />
      <path d="M 106 57 L 96 70 L 82 56 Z" fill="var(--salmon)" />
      <path
        d="M 198 40 C 190 31 162 22 120 22 C 84 22 56 31 34 38 L 34 42 C 56 49 84 58 120 58 C 162 58 190 49 198 40 Z"
        fill="var(--salmon)"
      />
      <path d="M 160 29 C 154 36 154 44 160 51" fill="none" stroke="var(--water-3)" strokeWidth={1.6} strokeLinecap="round" opacity={0.55} />
      <circle cx={181} cy={37} r={3} fill="var(--water-3)" />
    </g>
  );
}
