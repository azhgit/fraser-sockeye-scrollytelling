import { buildCuFacts } from "./cuFacts";
import { cuDataset } from "./cuData";
import { dataset } from "./data";
import { buildFacts } from "./facts";

const national = buildFacts(dataset);
const cu = buildCuFacts(cuDataset.units);
const { recent, baseline } = cuDataset.meta;

/** The facts for the real data: the national ones, and the ones about conservation units. Built once. */
export const facts = {
  text: {
    ...national.text,
    ...cu.text,
    // Years are written with an en dash, as in print.
    cuRecentYears: `${recent[0]}–${recent[1]}`,
    cuBaselineYears: `${baseline[0]}–${baseline[1]}`,
  },
  number: national.number,
  claims: { ...national.claims, ...cu.claims },
};

export type FactId = keyof typeof facts.text;
