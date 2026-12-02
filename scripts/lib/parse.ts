export type RawRecord = Record<string, string>;

export type StreamYear = {
  cuId: string;
  cuName: string;
  streamId: string;
  year: number;
  estimate: number;
  /** Where the stream is. Null when the source does not say. */
  lon: number | null;
  lat: number | null;
};

// The source CSV writes missing values as the string "NA".
const isMissing = (s: string | undefined) => s === undefined || s.trim() === "" || s.trim() === "NA";

function toNumber(s: string | undefined): number | null {
  if (isMissing(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseNuSedsRows(records: Iterable<RawRecord>): StreamYear[] {
  const out: StreamYear[] = [];
  for (const r of records) {
    if (r.SPECIES !== "Sockeye" || r.region !== "Fraser") continue;
    if (isMissing(r.cuid)) continue;
    const estimate = toNumber(r.MAX_ESTIMATE);
    if (estimate === null) continue;
    out.push({
      cuId: r.cuid,
      cuName: r.cu_name_pse,
      streamId: r.streamid,
      year: Number(r.Year),
      estimate,
      lon: toNumber(r.X_LONGT),
      lat: toNumber(r.Y_LAT),
    });
  }
  return out;
}
