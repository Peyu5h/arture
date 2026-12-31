import type * as Y from "yjs";
import { z } from "zod";

const Side = z.enum(["left", "center", "right"]);
const Row = z.enum(["top", "bottom"]);
export const NUMBERS = ["1", "1 of 9", "Page 1", "Page 1 of 9"] as const;

const Line = z.object({ text: z.string(), side: Side });
const Settings = {
  watermark: z.object({
    text: z.string(),
    color: z.string(),
    opacity: z.number(),
    // how much of the page it is wide
    size: z.number(),
    angle: z.number(),
    tiled: z.boolean(),
  }),
  numbers: z.object({
    look: z.enum(NUMBERS),
    row: Row,
    side: Side,
    // the page they begin on, and the number that one gets
    from: z.number(),
    first: z.number(),
  }),
  header: Line,
  footer: Line,
};
type Key = keyof typeof Settings;
export type Every = { [K in Key]?: z.infer<(typeof Settings)[K]> };
export type Side = z.infer<typeof Side>;

export const BEGIN: Required<Every> = {
  watermark: {
    text: "Draft",
    color: "#6b7280",
    opacity: 0.25,
    size: 0.6,
    angle: -45,
    tiled: false,
  },
  numbers: { look: "1 of 9", row: "bottom", side: "center", from: 1, first: 1 },
  header: { text: "", side: "left" },
  footer: { text: "", side: "left" },
};

// what is on every page is a part of the document, each kind on its own
export function readEvery(map: Y.Map<unknown>): Every {
  const all = Object.entries(Settings).flatMap(([key, shape]) => {
    const hit = shape.safeParse(map.get(key));
    return hit.success ? [[key, hit.data]] : [];
  });
  return Object.fromEntries(all);
}
