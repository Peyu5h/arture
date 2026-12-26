import { type Ink, path } from "@arture/assets/pen";
import type { Op } from "@arture/schema";

export type Fill = string | { colors: string[]; angle?: number; radial?: true; at?: number[] };
type More = Record<string, unknown>;

// how far each face rises and falls around its baseline, so words are placed by the line they
// stand on
const FACES = {
  Amita: [1.292, 0.65, 700],
  Modak: [0.994, 0.512, 400],
  "Rozha One": [0.998, 0.422, 400],
  "Tiro Devanagari Hindi": [0.755, 0.245, 400],
  Shrikhand: [1.026, 0.432, 400],
  Rasa: [0.728, 0.272, 500],
  Galada: [1.035, 0.592, 400],
  "Tiro Bangla": [0.755, 0.245, 400],
  Arima: [1.073, 0.56, 700],
  Manjari: [0.732, 0.366, 400],
  "Tiro Tamil": [0.755, 0.245, 400],
  "Tiro Gurmukhi": [0.755, 0.245, 400],
  "Baloo Paaji 2": [1.157, 0.614, 700],
  "Noto Nastaliq Urdu": [1.904, 0.596, 600],
  Outfit: [1, 0.26, 500],
  "Cormorant Garamond": [0.924, 0.287, 500],
} as const;
export type FaceName = keyof typeof FACES;

// a finished card as ops: the page first, then every layer from back to front
export function card(w: number, h: number, background: Fill) {
  const ops: Op[] = [{ op: "update", id: "page", props: { w, h, background } }];
  let [parent, n] = ["page", 0];
  const add = (type: "path" | "text" | "image" | "group", name: string, props: More) => {
    const id = `tmp_${++n}`;
    ops.push({ op: "create", id, type, parentId: parent, props: { name, ...props } } as Op);
    return id;
  };
  return {
    ops,
    draw: (name: string, ink: Ink | string, fill: Fill | null, more: More = {}) =>
      add("path", name, {
        d: typeof ink === "string" ? ink : path(ink),
        ...(fill && { fill }),
        ...more,
      }),
    // x is the middle, the left or the right end, by align; y the first baseline
    write: (
      name: string,
      text: string,
      font: FaceName,
      size: number,
      [x, y, width]: [x: number, y: number, width: number],
      color: string,
      more: More & { align?: "left" | "center" | "right"; lineHeight?: number } = {},
    ) => {
      const { align = "center", lineHeight = 1.3 } = more;
      const [up, down, weight] = FACES[font];
      const top = y - ((lineHeight - up - down) / 2 + up) * size;
      const left = align === "left" ? x : align === "right" ? x - width : x - width / 2;
      const height = lineHeight * size * text.split("\n").length;
      return add("text", name, {
        ...{ x: left, y: Math.round(top), w: width, h: Math.round(height) },
        ...{ text, font, size, weight, color, align, lineHeight },
        ...more,
      });
    },
    picture: (name: string, asset: string, [x, y, pw, ph]: number[], more: More = {}) =>
      add("image", name, { x, y, w: pw, h: ph, asset, fit: "fill", ...more }),
    // layers that belong together move together
    group: (name: string, make: () => void) => {
      const outer = parent;
      parent = add("group", name, { x: 0, y: 0, w, h });
      make();
      parent = outer;
    },
  };
}
export type Card = ReturnType<typeof card>;
