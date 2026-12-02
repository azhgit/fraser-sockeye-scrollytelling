import { describe, expect, it } from "vitest";
import { parseNuSedsRows, type RawRecord } from "./parse";

const rec = (over: Partial<RawRecord> = {}): RawRecord => ({
  SPECIES: "Sockeye",
  region: "Fraser",
  cuid: "732",
  cu_name_pse: "Takla-Trembleur-Early Stuart (cyclic)",
  streamid: "1001",
  Year: "1999",
  MAX_ESTIMATE: "1200",
  Y_LAT: "54.5",
  X_LONGT: "-125.25",
  ...over,
});

describe("parseNuSedsRows", () => {
  it("keeps a Fraser sockeye record and converts it to typed values", () => {
    const rows = parseNuSedsRows([rec()]);
    expect(rows).toEqual([
      {
        cuId: "732",
        cuName: "Takla-Trembleur-Early Stuart (cyclic)",
        streamId: "1001",
        year: 1999,
        estimate: 1200,
        lon: -125.25,
        lat: 54.5,
      },
    ]);
  });

  it("drops other species and other regions", () => {
    const rows = parseNuSedsRows([
      rec({ SPECIES: "Chinook" }),
      rec({ region: "Skeena" }),
      rec(),
    ]);
    expect(rows).toHaveLength(1);
  });

  it("drops records whose cuid is NA", () => {
    expect(parseNuSedsRows([rec({ cuid: "NA" })])).toEqual([]);
  });

  it("drops records whose estimate is NA or empty", () => {
    expect(
      parseNuSedsRows([rec({ MAX_ESTIMATE: "NA" }), rec({ MAX_ESTIMATE: "" })]),
    ).toEqual([]);
  });

  it("keeps an estimate of 0 as a real value", () => {
    const rows = parseNuSedsRows([rec({ MAX_ESTIMATE: "0" })]);
    expect(rows.map((r) => r.estimate)).toEqual([0]);
  });

  it("reads the stream's longitude and latitude as numbers", () => {
    const [row] = parseNuSedsRows([rec({ Y_LAT: "54.5", X_LONGT: "-125.25" })]);
    expect([row.lon, row.lat]).toEqual([-125.25, 54.5]);
  });

  it("keeps a record whose coordinates are NA or empty, and leaves its position unknown", () => {
    const rows = parseNuSedsRows([rec({ Y_LAT: "NA", X_LONGT: "NA" }), rec({ Y_LAT: "", X_LONGT: "" })]);
    expect(rows.map((r) => [r.lon, r.lat])).toEqual([[null, null], [null, null]]);
  });
});
