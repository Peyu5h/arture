import { Batch } from "@arture/sheet";
import { z } from "zod";

export const EditSheet = Batch;
export const ReadSheet = z.object({
  sheet: z.string().optional().describe("its name; the open one when left out"),
  at: z.string().optional().describe("an area, A41:H90; all of it when left out"),
});
export const SheetBody = z.object({
  kind: z.literal("sheet"),
  doc: z.string().transform((d) => d.slice(0, 60_000)),
});
