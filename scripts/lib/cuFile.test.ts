import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { buildCuSeriesFile } from "./build";

const HEADER = '"SPECIES","region","cuid","cu_name_pse","streamid","Year","MAX_ESTIMATE","Y_LAT","X_LONGT"';

/** One CSV line per year, 2000-2009, for one stream. `estimates` is indexed by year - 2000. */
const lines = (cuId: string, name: string, streamId: string, estimates: number[], lat: string, lon: string) =>
  estimates.map((e, i) => `"Sockeye","Fraser","${cuId}","${name}","${streamId}","${2000 + i}","${e}","${lat}","${lon}"`);

// CU 10: 100 a year, then 20 and 20 in the last two years. A ratio of 0.2, so "low". Its position is known.
// CU 11: 100 a year, then 150 and 150. A ratio of 1.5, so "high". Its position is "NA" in the source.
const CSV = [
  HEADER,
  ...lines("10", "Takla, Trembleur", "1", [100, 100, 100, 100, 100, 100, 100, 100, 20, 20], "54.5", "-125.25"),
  ...lines("11", "Chilko", "2", [100, 100, 100, 100, 100, 100, 100, 100, 150, 150], "NA", "NA"),
  '"Chinook","Fraser","12","Other","3","2009","999","50","-120"',
  '"Sockeye","Skeena","13","Elsewhere","4","2009","999","55","-128"',
].join("\n");

const OPTS = {
  fromYear: 2000,
  minCoverage: 0.7,
  recent: [2008, 2009] as [number, number],
  baseline: [2000, 2007] as [number, number],
  thresholds: { low: 0.5, high: 1 },
};

let csvPath: string;
let outPath: string;

beforeEach(async () => {
  const dir = await mkdtemp(join(tmpdir(), "cu-series-test-"));
  csvPath = join(dir, "in.csv");
  outPath = join(dir, "out.json");
  await writeFile(csvPath, CSV);
});

describe("buildCuSeriesFile", () => {
  it("writes one unit per Fraser sockeye CU, with its status, stream count, and position", async () => {
    await buildCuSeriesFile(csvPath, outPath, OPTS);
    const data = JSON.parse(await readFile(outPath, "utf8"));
    expect(data.units.map((u: Record<string, unknown>) => [u.cuId, u.cuName, u.status, u.streamCount, u.center])).toEqual([
      ["10", "Takla, Trembleur", "low", 1, [-125.25, 54.5]],
      ["11", "Chilko", "high", 1, null], // a position of "NA" is unknown, not (0, 0)
    ]);
  });

  it("records the source, the license, and the settings the numbers were worked out with", async () => {
    await buildCuSeriesFile(csvPath, outPath, OPTS);
    const data = JSON.parse(await readFile(outPath, "utf8"));
    expect(data.meta).toEqual({
      doi: "10.5281/zenodo.19959144",
      license: "CC BY 4.0",
      citation:
        "Pacific Salmon Foundation, Cleaned spawner survey data, Zenodo, doi:10.5281/zenodo.19959144, CC BY 4.0. Filtered and aggregated.",
      fromYear: 2000,
      minCoverage: 0.7,
      recent: [2008, 2009],
      baseline: [2000, 2007],
      thresholds: { low: 0.5, high: 1 },
    });
  });
});
