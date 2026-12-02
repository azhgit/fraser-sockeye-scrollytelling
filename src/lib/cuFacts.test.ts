import { describe, expect, it } from "vitest";
import { buildCuFacts } from "./cuFacts";
import type { CuStatus } from "../../scripts/lib/cuSeries";

const unit = (status: CuStatus, streamCount = 1) => ({ status, streamCount });

describe("buildCuFacts: counts", () => {
  it("counts the CUs, those with a comparison, those below and above average, and those with no recent data", () => {
    // low and mid are both below the long-term average. high is at or above it.
    const { text } = buildCuFacts([unit("low"), unit("low"), unit("mid"), unit("high"), unit("high"), unit("unknown")]);
    expect(text.cuTotal).toBe("6");
    expect(text.cuWithRatio).toBe("5");
    expect(text.cuBelow).toBe("3");
    expect(text.cuAbove).toBe("2");
    expect(text.cuUnknown).toBe("1");
  });
});

describe("buildCuFacts: how thin the samples are", () => {
  it("counts the CUs that rest on a single stream, including ones with no recent data", () => {
    const { text } = buildCuFacts([unit("low", 1), unit("mid", 2), unit("high", 1), unit("unknown", 1), unit("low", 22)]);
    expect(text.cuSingleStream).toBe("3");
  });
});

describe("buildCuFacts: the claim that most CUs are below average", () => {
  it.each([
    ["three of four below", [unit("low"), unit("mid"), unit("low"), unit("high")], true],
    ["exactly half below is not most", [unit("low"), unit("high")], false],
    ["more above than below", [unit("low"), unit("high"), unit("high")], false],
    ["CUs with no comparison do not count either way", [unit("low"), unit("unknown"), unit("unknown"), unit("unknown")], true],
    ["no CU has a comparison", [unit("unknown"), unit("unknown")], false],
    ["no CUs at all", [], false],
  ])("%s", (_name, units, expected) => {
    expect(buildCuFacts(units).claims["cus-mostly-below"]).toBe(expected);
  });
});
