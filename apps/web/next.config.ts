import type { NextConfig } from "next";
import { OCR_VERSION, serveOcr } from "./scripts/ocr";
import { PDFJS_VERSION, servePdfjs } from "./scripts/pdfjs";

servePdfjs(import.meta.dirname);
serveOcr(import.meta.dirname);

const keep = (value: string) => [{ key: "Cache-Control", value: `public, ${value}` }];

const config: NextConfig = {
  reactStrictMode: true,
  env: { PDFJS: `/pdfjs/${PDFJS_VERSION}/`, OCR: `/ocr/${OCR_VERSION}/` },
  devIndicators: false,
  transpilePackages: [
    "@arture/assets",
    "@arture/engine",
    "@arture/pdf",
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
    { source: "/pdfjs/:file*", headers: keep("max-age=31536000, immutable") },
    { source: "/ocr/:file*", headers: keep("max-age=31536000, immutable") },
    { source: "/meaning/:file*", headers: keep("max-age=2592000") },
    { source: "/thumbs/:file*", headers: keep("max-age=86400, stale-while-revalidate=604800") },
  ],
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default config;
