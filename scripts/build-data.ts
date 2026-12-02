import { buildDataset } from "./lib/build";

const CSV = process.argv[2] ?? "data/raw/nuseds.csv";
const OUT = process.argv[3] ?? "public/data/fraser-sockeye.json";

async function main() {
  const dataset = await buildDataset(CSV, OUT, { fromYear: 1950, minCoverage: 0.7 });
  console.log(`Wrote ${OUT}: ${dataset.years.length} years, ${dataset.meta.streamsIncluded} streams`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
