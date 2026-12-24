import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  transpilePackages: [
    "@arture/assets",
    "@arture/engine",
    "@arture/schema",
    "@arture/ui",
    "@arture/db",
    "@arture/templates",
    "@arture/video",
  ],
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: { "/api/[[...route]]": ["../../packages/db/drizzle/**"] },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default config;
