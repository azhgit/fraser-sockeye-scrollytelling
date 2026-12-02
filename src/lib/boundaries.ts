import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The ids of the CUs that have a boundary in the DFO data. Read on the server at build time.
 * Only the ids are returned, so the 160 KB of shapes never reaches the browser bundle (the map fetches them itself).
 */
export function boundaryIds(): string[] {
  const geo = JSON.parse(readFileSync(join(process.cwd(), "public/data/cu.geojson"), "utf8")) as {
    features: { properties: { cuId: string } }[];
  };
  return geo.features.map((f) => f.properties.cuId);
}
