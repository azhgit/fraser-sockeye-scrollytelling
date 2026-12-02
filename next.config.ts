import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// The story's words live in content/*.mdx. They are imported by src/lib/content.ts, not routed as pages.
const withMDX = createMDX({});

export default withMDX(nextConfig);
