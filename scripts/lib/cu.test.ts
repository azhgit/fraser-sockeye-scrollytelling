import { describe, expect, it } from "vitest";
import { joinCUs, validateCollection, type CU, type Feature } from "./cu";

const square = (x: number, y: number): Feature["geometry"] => ({
  type: "Polygon",
  coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]]],
});

// Boundary names differ from the names the rest of the data uses, so they must not be used for display.
const boundary = (fullCuIn: string, name: string, x = -122, y = 50): Feature => ({
  type: "Feature",
  properties: { FULL_CU_IN: fullCuIn, CU_Name: name },
  geometry: square(x, y),
});

const cu = (cuId: string, fullCuIn: string, name: string): CU => ({ cuId, fullCuIn, name });

describe("joinCUs", () => {
  it("matches a boundary to its CU by FULL_CU_IN and uses the CU's own id and name", () => {
    const { features } = joinCUs(
      [cu("713", "SEL-03-03", "Harrison-Downstream Migrating-Late")],
      [boundary("SEL-03-03", "Harrison-Downstream Migrating-Late Timing")],
    );
    expect(features).toHaveLength(1);
    expect(features[0].properties).toEqual({
      cuId: "713",
      cuName: "Harrison-Downstream Migrating-Late",
      fullCuIn: "SEL-03-03",
    });
    expect(features[0].geometry).toEqual(square(-122, 50));
  });

  it("lists the CUs that have no boundary, including a CU whose FULL_CU_IN is empty", () => {
    const cus = [
      cu("713", "SEL-03-03", "Harrison"),
      cu("756", "SEL-03-07", "Alouette-Early Summer"), // has an id, but the boundary file has no such CU
      cu("760", "", "Adams-Early Summer"), // has no FULL_CU_IN at all
    ];
    // A boundary with an empty FULL_CU_IN must not be matched to the CU with an empty FULL_CU_IN.
    const { features, unmatched } = joinCUs(cus, [boundary("SEL-03-03", "Harrison"), boundary("", "Unnamed")]);
    expect(features.map((f) => f.properties.cuId)).toEqual(["713"]);
    expect(unmatched.map((c) => c.cuId)).toEqual(["756", "760"]);
  });

  it("throws when two boundaries claim the same FULL_CU_IN, instead of quietly picking one", () => {
    const twice = [boundary("SEL-03-03", "A", -122), boundary("SEL-03-03", "B", -120)];
    expect(() => joinCUs([cu("713", "SEL-03-03", "Harrison")], twice)).toThrow(/SEL-03-03/);
  });
});

const feature = (cuId: string, geometry: Feature["geometry"]): Feature => ({
  type: "Feature",
  properties: { cuId, cuName: `CU ${cuId}`, fullCuIn: `SEL-${cuId}` },
  geometry,
});
const collection = (...features: Feature[]) => ({ type: "FeatureCollection" as const, features });
const OPTS = { maxBytes: 100_000 };

describe("validateCollection", () => {
  it("accepts polygons inside British Columbia", () => {
    expect(() => validateCollection(collection(feature("713", square(-122, 50))), OPTS)).not.toThrow();
  });

  it("rejects a geometry that is not a polygon, and names the CU", () => {
    const point = feature("713", { type: "Point", coordinates: [-122, 50] });
    expect(() => validateCollection(collection(point), OPTS)).toThrow(/713.*Polygon/);
  });

  it("rejects coordinates outside British Columbia, such as metres instead of degrees", () => {
    // What a server returns when it is not asked for longitude and latitude (Web Mercator metres).
    const metres = feature("713", {
      type: "Polygon",
      coordinates: [[[-13700000, 6600000], [-13699000, 6600000], [-13699000, 6601000], [-13700000, 6600000]]],
    });
    expect(() => validateCollection(collection(metres), OPTS)).toThrow(/713.*outside/i);
  });

  it("rejects coordinates written as latitude then longitude", () => {
    const swapped = feature("713", {
      type: "Polygon",
      coordinates: [[[50, -122], [51, -122], [51, -121], [50, -122]]],
    });
    expect(() => validateCollection(collection(swapped), OPTS)).toThrow(/713.*outside/i);
  });

  it("rejects a ring with fewer than four positions, which cannot enclose an area", () => {
    const thin = feature("713", { type: "Polygon", coordinates: [[[-122, 50], [-121, 50], [-122, 50]]] });
    expect(() => validateCollection(collection(thin), OPTS)).toThrow(/713.*four/i);
  });

  it("rejects a ring that does not end where it started", () => {
    const open = feature("713", { type: "Polygon", coordinates: [[[-122, 50], [-121, 50], [-121, 51], [-122, 51]]] });
    expect(() => validateCollection(collection(open), OPTS)).toThrow(/713.*close/i);
  });

  it("checks every polygon of a MultiPolygon", () => {
    const multi = feature("713", {
      type: "MultiPolygon",
      coordinates: [square(-122, 50).coordinates, [[[-122, 50], [-121, 50], [-122, 50]]]],
    });
    expect(() => validateCollection(collection(multi), OPTS)).toThrow(/713.*four/i);
  });

  it("rejects a collection that is larger than the byte budget", () => {
    const fc = collection(feature("713", square(-122, 50)));
    const size = Buffer.byteLength(JSON.stringify(fc));
    expect(() => validateCollection(fc, { maxBytes: size })).not.toThrow(); // exactly at the limit is fine
    expect(() => validateCollection(fc, { maxBytes: size - 1 })).toThrow(/bytes/i);
  });
});
