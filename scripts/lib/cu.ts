/** A conservation unit as the survey data names it. */
export type CU = { cuId: string; fullCuIn: string; name: string };

export type Feature = {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown };
};

export type FeatureCollection = { type: "FeatureCollection"; features: Feature[] } & Record<string, unknown>;

/**
 * Attach each boundary to its CU. The join key is FULL_CU_IN. The boundary file spells CU names its own way,
 * so the CU's own id and name replace the boundary's properties.
 */
export function joinCUs(cus: CU[], boundaries: Feature[]): { features: Feature[]; unmatched: CU[] } {
  const features: Feature[] = [];
  const unmatched: CU[] = [];
  for (const c of cus) {
    // A CU with no FULL_CU_IN has nothing to join on. Never match "" to a boundary that also has no id.
    const found = c.fullCuIn === "" ? [] : boundaries.filter((f) => f.properties.FULL_CU_IN === c.fullCuIn);
    if (found.length > 1) throw new Error(`${found.length} boundaries share FULL_CU_IN "${c.fullCuIn}". Refusing to pick one.`);
    const b = found[0];
    if (!b) {
      unmatched.push(c);
      continue;
    }
    features.push({
      type: "Feature",
      properties: { cuId: c.cuId, cuName: c.name, fullCuIn: c.fullCuIn },
      geometry: b.geometry,
    });
  }
  return { features, unmatched };
}

// A generous box around British Columbia, in degrees. A wrong projection or swapped axes lands far outside it.
const BC = { minLon: -141, maxLon: -113, minLat: 47, maxLat: 61 };

/** Every [lon, lat] position in a Polygon or MultiPolygon. */
function* positions(coordinates: unknown): Generator<[number, number]> {
  if (Array.isArray(coordinates) && typeof coordinates[0] === "number") {
    yield coordinates as unknown as [number, number];
  } else if (Array.isArray(coordinates)) {
    for (const c of coordinates) yield* positions(c);
  }
}

/** Every ring (outer boundary or hole) of a Polygon or MultiPolygon. */
function rings(geometry: Feature["geometry"]): [number, number][][] {
  const polygons = (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates) as [number, number][][][];
  return polygons.flat();
}

const label = (f: Feature) => `CU ${String(f.properties.cuId ?? "?")}`;

/** Check a collection before it is written, so a wrong download stops the script instead of shipping a bad map. */
export function validateCollection(collection: FeatureCollection, opts: { maxBytes: number }): void {
  const bytes = Buffer.byteLength(JSON.stringify(collection));
  if (bytes > opts.maxBytes) throw new Error(`The collection is ${bytes} bytes, over the budget of ${opts.maxBytes} bytes. Simplify more.`);
  for (const f of collection.features) {
    if (f.geometry.type !== "Polygon" && f.geometry.type !== "MultiPolygon") {
      throw new Error(`${label(f)}: geometry is ${f.geometry.type}, expected Polygon or MultiPolygon.`);
    }
    for (const ring of rings(f.geometry)) {
      if (ring.length < 4) throw new Error(`${label(f)}: a ring has ${ring.length} positions, it needs at least four.`);
      const [a, b] = [ring[0], ring[ring.length - 1]];
      if (a[0] !== b[0] || a[1] !== b[1]) throw new Error(`${label(f)}: a ring does not close (its last position differs from its first).`);
    }
    for (const [lon, lat] of positions(f.geometry.coordinates)) {
      if (lon < BC.minLon || lon > BC.maxLon || lat < BC.minLat || lat > BC.maxLat) {
        throw new Error(`${label(f)}: position [${lon}, ${lat}] is outside British Columbia. Wrong projection or axis order?`);
      }
    }
  }
}
