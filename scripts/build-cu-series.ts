import { buildCuSeriesFile } from "./lib/build";
import { CU_SETTINGS } from "./lib/settings";

const CSV = process.argv[2] ?? "data/raw/nuseds.csv";
const OUT = process.argv[3] ?? "public/data/cu-series.json";

async function main() {
  const { units } = await buildCuSeriesFile(CSV, OUT, CU_SETTINGS);
  const count = (s: string) => units.filter((u) => u.status === s).length;
  console.log(
    `Wrote ${OUT}: ${units.length} CUs. low ${count("low")}, mid ${count("mid")}, high ${count("high")}, unknown ${count("unknown")}.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
