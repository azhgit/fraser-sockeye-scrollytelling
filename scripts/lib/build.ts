import { createReadStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { parse } from "csv-parse";
import { aggregate, type AggregateOptions, type YearTotal } from "./aggregate";
import { buildCuSeries, type CuOptions, type CuUnit } from "./cuSeries";
import { parseNuSedsRows, type RawRecord } from "./parse";

const DOI = "10.5281/zenodo.19959144";
const LICENSE = "CC BY 4.0";
const CITATION = `Pacific Salmon Foundation, Cleaned spawner survey data, Zenodo, doi:${DOI}, ${LICENSE}. Filtered and aggregated.`;

export type Dataset = {
  meta: {
    doi: string;
    license: string;
    citation: string;
    fromYear: number;
    minCoverage: number;
    streamsIncluded: number;
  };
  years: YearTotal[];
};

export async function buildDataset(
  csvPath: string,
  outPath: string,
  opts: AggregateOptions,
): Promise<Dataset> {
  const rows = parseNuSedsRows(await readRecords(csvPath));
  const { years, streamsIncluded } = aggregate(rows, opts);
  const dataset: Dataset = {
    meta: {
      doi: DOI,
      license: LICENSE,
      citation: CITATION,
      fromYear: opts.fromYear,
      minCoverage: opts.minCoverage,
      streamsIncluded,
    },
    years,
  };
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(dataset));
  return dataset;
}

// Stream the file so a 300 MB CSV never sits in memory as one string.
// Rows of other species are dropped here, before they pile up in memory.
export async function readRecords(csvPath: string): Promise<RawRecord[]> {
  const parser = createReadStream(csvPath).pipe(parse({ columns: true, bom: true }));
  const records: RawRecord[] = [];
  for await (const r of parser as AsyncIterable<RawRecord>) {
    if (r.SPECIES === "Sockeye" && r.region === "Fraser") records.push(r);
  }
  return records;
}

export type CuDataset = {
  meta: {
    doi: string;
    license: string;
    citation: string;
    fromYear: number;
    minCoverage: number;
    recent: [number, number];
    baseline: [number, number];
    thresholds: { low: number; high: number };
  };
  units: CuUnit[];
};

/** Per-CU summaries for the map: yearly series, position, and recent-against-long-term status. */
export async function buildCuSeriesFile(
  csvPath: string,
  outPath: string,
  opts: CuOptions,
): Promise<CuDataset> {
  const rows = parseNuSedsRows(await readRecords(csvPath));
  const dataset: CuDataset = {
    meta: {
      doi: DOI,
      license: LICENSE,
      citation: CITATION,
      fromYear: opts.fromYear,
      minCoverage: opts.minCoverage,
      recent: opts.recent,
      baseline: opts.baseline,
      thresholds: opts.thresholds,
    },
    units: buildCuSeries(rows, opts),
  };
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(dataset));
  return dataset;
}
