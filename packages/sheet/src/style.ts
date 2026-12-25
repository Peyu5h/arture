import { z } from "zod";

const Color = z.string().regex(/^#[0-9a-f]{6}$/i);
// one side of a border: how it is drawn and in what colour
const Edge = z.object({
  w: z.enum(["thin", "medium", "thick", "double", "dotted"]),
  c: Color.optional(),
});
export type Edge = z.infer<typeof Edge>;

// how a cell looks. absent means the usual, null takes it away
export const Style = z.object({
  bold: z.literal(true).nullish(),
  italic: z.literal(true).nullish(),
  underline: z.literal(true).nullish(),
  strike: z.literal(true).nullish(),
  color: Color.nullish(),
  fill: Color.nullish(),
  size: z.number().min(6).max(96).nullish(),
  align: z.enum(["left", "center", "right"]).nullish(),
  valign: z.enum(["top", "middle", "bottom"]).nullish(),
  wrap: z.literal(true).nullish(),
  // an excel format code
  format: z.string().max(120).nullish(),
  top: Edge.nullish(),
  right: Edge.nullish(),
  bottom: Edge.nullish(),
  left: Edge.nullish(),
});
export type StylePatch = z.infer<typeof Style>;
export type Style = { [K in keyof StylePatch]?: NonNullable<StylePatch[K]> };
export const STYLE_KEYS = Object.keys(Style.shape) as (keyof Style)[];
export const SIDES = ["top", "right", "bottom", "left"] as const;
export type Side = (typeof SIDES)[number];

// over what was there; nothing left means no style at all
export function restyled(old: StylePatch | undefined, patch: StylePatch): StylePatch | undefined {
  const next = { ...old, ...patch };
  for (const k of STYLE_KEYS) if (next[k] === undefined || next[k] === null) delete next[k];
  return Object.keys(next).length ? next : undefined;
}

export const FORMATS = {
  number: "#,##0.00",
  whole: "#,##0",
  percent: "0%",
  currency: '"$"#,##0.00',
  date: "yyyy-mm-dd",
  time: "hh:mm",
  datetime: "yyyy-mm-dd hh:mm",
  scientific: "0.00E+00",
  text: "@",
} as const;
