import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The share card and OG images read these with fs at runtime. Tracing usually finds them; this
  // makes sure every function that might render a card ships them (about 45 KB).
  outputFileTracingIncludes: {
    "/**": ["./assets/fonts/*.woff"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
