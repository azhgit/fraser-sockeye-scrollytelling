import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { readRecords } from "./lib/build";
import { joinCUs, validateCollection, type CU, type Feature, type FeatureCollection } from "./lib/cu";

const CSV = process.argv[2] ?? "data/raw/nuseds.csv";
const OUT = process.argv[3] ?? "public/data/cu.geojson";

/** Simplify the shapes on the server to about 330 m. Small CUs keep their shape (checked: 96% or more of the area). */
const SIMPLIFY_DEGREES = 0.003;
const MAX_BYTES = 250_000;

const BASE = "https://egisp.dfo-mpo.gc.ca/arcgis/rest/services/open_data_donnees_ouvertes";
// Layer 2 of each service is the CU boundary. Lake-type CUs are SEL-*, river-type CUs are SER-*.
const SERVICES = [
  { prefix: "SEL-", url: `${BASE}/pacific_salmon_conservation_unit_sel_en/MapServer/2/query` },
  { prefix: "SER-", url: `${BASE}/pacific_salmon_conservation_unit_ser_en/MapServer/2/query` },
];

/** The Fraser sockeye CUs in the survey data. "NA" or blank means the CU has no FULL_CU_IN. */
async function fraserSockeyeCUs(csvPath: string): Promise<CU[]> {
  const byId = new Map<string, CU>();
  for (const r of await readRecords(csvPath)) {
    if (!r.cuid || r.cuid === "NA" || byId.has(r.cuid)) continue;
    const fullCuIn = !r.FULL_CU_IN || r.FULL_CU_IN === "NA" ? "" : r.FULL_CU_IN;
    byId.set(r.cuid, { cuId: r.cuid, fullCuIn, name: r.cu_name_pse });
  }
  return [...byId.values()].sort((a, b) => Number(a.cuId) - Number(b.cuId));
}

async function fetchBoundaries(url: string, fullCuIns: string[]): Promise<Feature[]> {
  if (fullCuIns.length === 0) return [];
  const params = new URLSearchParams({
    where: `FULL_CU_IN IN (${fullCuIns.map((id) => `'${id}'`).join(",")})`,
    outFields: "FULL_CU_IN,CU_Name",
    outSR: "4326", // longitude and latitude, which is what Mapbox expects
    geometryPrecision: "4", // about 11 m
    maxAllowableOffset: String(SIMPLIFY_DEGREES),
    f: "geojson",
  });
  const res = await fetch(`${url}?${params}`);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const body = (await res.json()) as { features?: Feature[]; error?: { message?: string } };
  if (!body.features) throw new Error(`${url} returned no features: ${body.error?.message ?? "unknown error"}`);
  return body.features;
}

async function main() {
  const cus = await fraserSockeyeCUs(CSV);
  const boundaries: Feature[] = [];
  for (const { prefix, url } of SERVICES) {
    boundaries.push(...(await fetchBoundaries(url, cus.map((c) => c.fullCuIn).filter((id) => id.startsWith(prefix)))));
  }

  const { features, unmatched } = joinCUs(cus, boundaries);
  const collection: FeatureCollection = {
    type: "FeatureCollection",
    meta: {
      source: "Fisheries and Oceans Canada, Pacific Salmon Conservation Units (Lake Type and River Type Sockeye), CU Boundary layers",
      datasets: [
        "https://open.canada.ca/data/en/dataset/39aa4ce0-7185-448a-be87-9b69a87854a4",
        "https://open.canada.ca/data/en/dataset/6c8bc9b9-5f99-48fc-bd28-3c0af2ec379e",
      ],
      license: "Open Government Licence - Canada",
      attribution: "Contains information licensed under the Open Government Licence - Canada.",
      note: `Shapes simplified to about ${SIMPLIFY_DEGREES} degrees. Joined to the survey data by FULL_CU_IN.`,
      retrieved: new Date().toISOString().slice(0, 10),
      withoutBoundary: unmatched.map((c) => ({ cuId: c.cuId, cuName: c.name })),
    },
    features,
  };

  validateCollection(collection, { maxBytes: MAX_BYTES });
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(collection));
  const kb = (Buffer.byteLength(JSON.stringify(collection)) / 1024).toFixed(0);
  console.log(`Wrote ${OUT}: ${features.length} of ${cus.length} CUs have a boundary, ${kb} KB.`);
  for (const c of unmatched) console.log(`  no boundary: CU ${c.cuId} ${c.name} (FULL_CU_IN "${c.fullCuIn}")`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
