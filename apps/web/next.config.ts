import type { NextConfig } from "next";

const keep = (value: string) => [{ key: "Cache-Control", value: `public, ${value}` }];

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: [
    "@arture/assets",
    "@arture/engine",
    "@arture/photo",
    "@arture/schema",
    "@arture/search",
    "@arture/ui",
    "@arture/db",
    "@arture/templates",
    "@arture/video",
  ],
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: { "/api/[[...route]]": ["../../packages/db/drizzle/**"] },
  // files in public are asked for again on every visit unless told otherwise
  headers: async () => [
    { source: "/fonts/:file*", headers: keep("max-age=2592000") },
    { source: "/meaning/:file*", headers: keep("max-age=2592000") },
    { source: "/thumbs/:file*", headers: keep("max-age=86400, stale-while-revalidate=604800") },
  ],
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default config;
