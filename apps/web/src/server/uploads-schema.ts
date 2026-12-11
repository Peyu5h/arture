import { z } from "zod";

// svg is excluded: it can carry script and needs sanitising first
export const UPLOAD_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
export const MAX_UPLOAD = 20 * 1024 * 1024;

export const UploadMeta = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  mime: z.enum(UPLOAD_MIME as [string, ...string[]]),
  bytes: z.number().int().min(1).max(MAX_UPLOAD),
  width: z.number().int().min(1).max(20000),
  height: z.number().int().min(1).max(20000),
  name: z.string().max(200).default(""),
});
export type UploadMeta = z.infer<typeof UploadMeta>;

export const Asset = UploadMeta.extend({ id: z.string(), url: z.string(), createdAt: z.string() });
export type Asset = z.infer<typeof Asset>;

export const Signed = z.union([
  z.object({ ok: z.literal(true), done: z.literal(true), asset: Asset }),
  z.object({
    ok: z.literal(true),
    done: z.literal(false),
    url: z.string(),
    fields: z.record(z.string(), z.string()),
  }),
  z.object({ ok: z.literal(false), error: z.string(), missing: z.array(z.string()).optional() }),
]);
