import type { MDXComponents } from "mdx/types";
import { Count, Fact } from "@/components/Fact";

// Components every MDX file can use without importing them.
const components: MDXComponents = { Fact, Count };

export function useMDXComponents(): MDXComponents {
  return components;
}
