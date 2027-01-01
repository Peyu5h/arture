import type { MetadataRoute } from "next";
import { FOUND } from "@/found/pages";
import { TOOLS } from "@/found/tools";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/templates", ...TOOLS.map((t) => `/tools/${t.slug}`)];
  return [...pages, ...FOUND.map((f) => f.href)].map((p) => ({ url: SITE + p }));
}
