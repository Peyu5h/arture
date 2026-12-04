import { z } from "zod";

export const SCHEMA_VERSION = 1;

export const DocKind = z.enum(["design", "deck", "doc", "sheet", "image", "video", "site"]);

export const Asset = z.object({
  id: z.string(),
  kind: z.enum(["image", "svg", "font", "video", "audio"]),
  hash: z.string(),
  url: z.string(),
  mime: z.string(),
  w: z.number().optional(),
  h: z.number().optional(),
});

export const DocMeta = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: z.string(),
  kind: DocKind,
  title: z.string(),
});

export type DocKind = z.infer<typeof DocKind>;
export type Asset = z.infer<typeof Asset>;
export type DocMeta = z.infer<typeof DocMeta>;
