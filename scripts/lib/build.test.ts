import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { buildDataset } from "./build";

const HEADER = '"SPECIES","region","cuid","cu_name_pse","streamid","Year","MAX_ESTIMATE"';

// Two Fraser sockeye streams over 1950-1952, plus rows that must be dropped.
// "Takla, Trembleur" has a comma inside quotes, like the real file.
const CSV = [
  HEADER,
  '"Sockeye","Fraser","732","Takla, Trembleur","1","1950","100"',
  '"Sockeye","Fraser","732","Takla, Trembleur","1","1951","200"',
  '"Sockeye","Fraser","732","Takla, Trembleur","1","1952","300"',
  '"Sockeye","Fraser","739","Shuswap-Late","2","1950","1"',
  '"Sockeye","Fraser","739","Shuswap-Late","2","1951","2"',
  '"Sockeye","Fraser","739","Shuswap-Late","2","1952","NA"',
  '"Sockeye","Fraser","NA","NA","3","1950","999"',
  '"Chinook","Fraser","10","Other","4","1950","999"',
].join("\n");

let dir: string;
let csvPath: string;
let outPath: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "build-test-"));
  csvPath = join(dir, "in.csv");
  outPath = join(dir, "out.json");
  await writeFile(csvPath, CSV);
});

describe("buildDataset", () => {
  it("writes yearly totals for the streams that pass the filters", async () => {
    // Stream 2 has 2 of 3 years (67%), below the 70% threshold, so only stream 1 counts.
    await buildDataset(csvPath, outPath, { fromYear: 1950, minCoverage: 0.7 });
    const data = JSON.parse(await readFile(outPath, "utf8"));
    expect(data.years).toEqual([
      { year: 1950, total: 100, streamCount: 1 },
      { year: 1951, total: 200, streamCount: 1 },
      { year: 1952, total: 300, streamCount: 1 },
    ]);
  });

  it("records the source, license, and the filters that were applied", async () => {
    await buildDataset(csvPath, outPath, { fromYear: 1950, minCoverage: 0.7 });
    const data = JSON.parse(await readFile(outPath, "utf8"));
    expect(data.meta).toEqual({
      doi: "10.5281/zenodo.19959144",
      license: "CC BY 4.0",
      citation:
        "Pacific Salmon Foundation, Cleaned spawner survey data, Zenodo, doi:10.5281/zenodo.19959144, CC BY 4.0. Filtered and aggregated.",
      fromYear: 1950,
      minCoverage: 0.7,
      streamsIncluded: 1,
    });
  });
});
