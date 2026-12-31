import { Cut } from "@arture/video";
import { z } from "zod";

const Font = z.object({
  family: z.string(),
  url: z.string(),
  weight: z.string(),
  italic: z.boolean(),
  range: z.string().optional(),
});
export type ExportFont = z.infer<typeof Font>;

export const ToWorker = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("start"),
    cut: Cut,
    size: z.object({ w: z.number().int(), h: z.number().int() }),
    files: z.map(z.string(), z.instanceof(Blob)),
    fonts: z.array(Font),
    fallbacks: z.array(z.string()),
    // where in the origin's private files the result is written
    path: z.string(),
  }),
  z.object({
    type: z.literal("sound"),
    cut: Cut,
    files: z.map(z.string(), z.instanceof(Blob)),
    path: z.string(),
  }),
  z.object({
    type: z.literal("backward"),
    blob: z.instanceof(Blob),
    // seconds of it
    from: z.number(),
    to: z.number(),
    path: z.string(),
  }),
  z.object({
    type: z.literal("clean"),
    blob: z.instanceof(Blob),
    seconds: z.number(),
    path: z.string(),
  }),
  z.object({ type: z.literal("cancel") }),
]);
export type ToWorker = z.infer<typeof ToWorker>;

export const FromWorker = z.discriminatedUnion("type", [
  z.object({ type: z.literal("progress"), done: z.number(), total: z.number() }),
  z.object({
    type: z.literal("done"),
    // the file itself when it could not be written to disk
    bytes: z.instanceof(ArrayBuffer).optional(),
  }),
  z.object({ type: z.literal("failed"), error: z.string() }),
]);
export type FromWorker = z.infer<typeof FromWorker>;
