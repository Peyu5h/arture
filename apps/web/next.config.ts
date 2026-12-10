import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: { position: "bottom-right" },
  transpilePackages: [
    "@arture/assets",
    "@arture/engine",
    "@arture/schema",
    "@arture/ui",
    "@arture/db",
    "@arture/templates",
  ],
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: { "/api/[[...route]]": ["../../packages/db/drizzle/**"] },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default config;
