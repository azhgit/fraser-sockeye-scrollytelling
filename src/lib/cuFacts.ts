import type { CuStatus } from "../../scripts/lib/cuSeries";

type CuLike = { status: CuStatus; streamCount: number };

export type CuFacts = {
  text: {
    cuTotal: string;
    cuWithRatio: string;
    cuBelow: string;
    cuAbove: string;
    cuUnknown: string;
    /** CUs whose numbers come from one stream only. */
    cuSingleStream: string;
  };
  /** Statements the copy may make. See `checkClaims`. */
  claims: {
    /** More than half of the CUs that have a comparison are below their long-term average. */
    "cus-mostly-below": boolean;
  };
};

/** The counts the map chapter's copy uses, worked out from the CU data so the copy never types them by hand. */
export function buildCuFacts(units: CuLike[]): CuFacts {
  const count = (...statuses: CuStatus[]) => units.filter((u) => statuses.includes(u.status)).length;
  const withRatio = count("low", "mid", "high");
  const below = count("low", "mid");
  return {
    text: {
      cuTotal: String(units.length),
      cuWithRatio: String(withRatio),
      // Low and mid are both under the long-term average. High is at or above it.
      cuBelow: String(below),
      cuAbove: String(count("high")),
      cuUnknown: String(count("unknown")),
      cuSingleStream: String(units.filter((u) => u.streamCount === 1).length),
    },
    // Strictly more than half. CUs with no comparison are left out of both sides.
    claims: { "cus-mostly-below": below > withRatio / 2 },
  };
}
