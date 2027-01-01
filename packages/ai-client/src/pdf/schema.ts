import { Color } from "@arture/schema";
import { z } from "zod";

// pages go by the number they had when the batch began, lines by the one they were read with
const page = z.number().int().min(1);
const pages = z.array(page).min(1);
const pt = z.number();
const at = { x: pt, y: pt, w: pt, h: pt };
const box = z.object(at).partial().shape;

const Where = {
  find: z.string().min(1).optional().describe("every place these words are at"),
  pages: pages.optional().describe("where to find them; all when left out"),
  page: page.optional(),
  line: z.number().int().min(1).optional().describe("a whole line of page"),
};
const Look = {
  size: z.number().positive().optional(),
  color: Color.optional(),
  font: z.string().optional().describe("a Google font"),
  weight: z.number().optional(),
  italic: z.boolean().optional(),
  align: z.enum(["left", "center", "right"]).optional(),
};
const Side = z.enum(["left", "center", "right"]);
const Row = z.object({ text: z.string(), side: Side.default("center") });

export const PdfStep = z.discriminatedUnion("do", [
  z.object({
    do: z.literal("write"),
    page,
    line: z.number().int().min(1),
    text: z.string().describe("what the line says from now on; empty takes it out"),
  }),
  z.object({
    do: z.literal("replace"),
    find: z.string().min(1),
    with: z.string(),
    pages: pages.optional(),
  }),
  z.object({
    do: z.literal("mark"),
    as: z.enum(["highlight", "underline", "strike"]),
    ...Where,
    color: Color.optional(),
  }),
  z.object({ do: z.literal("hide"), ...Where, ...box }),
  z.object({ do: z.literal("note"), text: z.string().min(1), ...Where, x: box.x, y: box.y }),
  z.object({
    do: z.literal("text"),
    page,
    text: z.string().min(1),
    x: pt,
    y: pt,
    w: pt.optional().describe("lines break there"),
    ...Look,
  }),
  z.object({
    do: z.literal("shape"),
    page,
    kind: z.enum(["line", "arrow", "rectangle", "ellipse"]),
    ...at,
    color: Color.default("#111111"),
    width: z.number().positive().default(1.5),
    fill: Color.optional(),
  }),
  z.object({
    do: z.literal("layer"),
    id: z.string(),
    text: z.string().optional(),
    ...box,
    ...Look,
    remove: z.boolean().optional(),
  }),
  z.object({
    do: z.literal("fill"),
    field: z.string(),
    value: z.union([z.string(), z.array(z.string()), z.boolean()]),
  }),
  z.object({ do: z.literal("turn"), pages, by: z.literal([90, -90, 180]) }),
  z.object({
    do: z.literal("move"),
    pages,
    before: page.nullable().describe("null puts them at the end"),
  }),
  z.object({
    do: z.literal("crop"),
    pages,
    cut: z
      .union([z.literal("margins"), z.tuple([pt, pt, pt, pt])])
      .nullable()
      .describe("what is empty, or points off the top, right, bottom and left; null undoes it"),
  }),
  z.object({
    do: z.literal("scan"),
    pages: pages.optional().describe("else every scan"),
    language: z.string().default("eng").describe("eng, hin, fra"),
  }),
  z.object({ do: z.literal("copy"), pages }),
  z.object({ do: z.literal("remove"), pages }),
  z.object({ do: z.literal("blank"), after: z.number().int().min(0) }),
  z.object({
    do: z.literal("every"),
    watermark: z
      .object({
        text: z.string().min(1),
        color: Color.optional(),
        opacity: z.number().min(0.05).max(1).optional(),
        angle: z.number().optional(),
        tiled: z.boolean().optional(),
      })
      .nullish(),
    numbers: z
      .object({
        look: z.enum(["1", "1 of 9", "Page 1", "Page 1 of 9"]).optional(),
        row: z.enum(["top", "bottom"]).optional(),
        side: Side.optional(),
        from: page.optional(),
        first: z.number().int().optional(),
      })
      .nullish(),
    header: Row.nullish(),
    footer: Row.nullish(),
  }),
]);
export type PdfStep = z.infer<typeof PdfStep>;

export const EditPdf = z.object({
  label: z.string().min(3).max(60).describe("what this does, for the person: Mark the deadlines"),
  edits: z.array(PdfStep).min(1).max(60),
});
export type EditPdf = z.infer<typeof EditPdf>;

export const ReadPdf = z.object({
  pages: pages.optional(),
  find: z.string().min(1).optional().describe("only the lines with these words, in all pages"),
});
export const LookPdf = z.object({ page });
