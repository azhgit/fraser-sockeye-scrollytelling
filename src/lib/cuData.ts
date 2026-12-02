import raw from "../../public/data/cu-series.json";
import type { CuDataset } from "../../scripts/lib/build";

// The JSON is written by `npm run build:cu-series`. TypeScript reads `status` as a plain string and `center` as a
// number list, so the file is cast to the type the script wrote it with.
export const cuDataset = raw as unknown as CuDataset;
export type { CuDataset };
