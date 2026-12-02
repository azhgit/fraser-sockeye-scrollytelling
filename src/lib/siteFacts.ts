import { dataset } from "./data";
import { buildFacts } from "./facts";

/** The facts for the real dataset. Built once; the MDX components and the page read the same object. */
export const facts = buildFacts(dataset);
