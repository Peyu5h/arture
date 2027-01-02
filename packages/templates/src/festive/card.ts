import type { Paint } from "@arture/assets/festive";
import { type Ink, type Pt, path, put } from "@arture/assets/pen";
import type { Op } from "@arture/schema";
import { CUTS, type PHOTOS } from "../photos";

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
  Geist: [1.005, 0.295, 500],
  "Instrument Serif": [0.99, 0.31, 400],
  Anton: [1.176, 0.329, 400],
  "Bricolage Grotesque": [0.93, 0.27, 700],
  Fraunces: [0.978, 0.255, 500],
  "Archivo Black": [0.878, 0.21, 400],
  "Bebas Neue": [0.9, 0.3, 400],
  "Abril Fatface": [1.058, 0.291, 400],
  "DM Serif Display": [1.036, 0.335, 400],
  "Playfair Display": [1.082, 0.251, 700],
  Pacifico: [1.303, 0.453, 400],
  Caveat: [0.96, 0.3, 600],
  Unbounded: [0.995, 0.245, 700],
  "Baloo 2": [1.078, 0.524, 700],
  "Yatra One": [0.991, 0.487, 400],
  Kalam: [1.063, 0.531, 400],
  "Anek Devanagari": [1.013, Math.LN2, 700],
  "Baloo Thambi 2": [1.078, 0.486, 700],
  Kavivanar: [1.065, 0.417, 400],
  "Anek Tamil": [0.982, 0.426, 700],
  Ramaraja: [0.988, 0.725, 400],
  "Anek Telugu": [0.9, 0.6, 700],
  "Tiro Telugu": [0.755, 0.245, 400],
  "Tiro Kannada": [0.755, 0.245, 400],
  "Anek Kannada": [1.015, 0.655, 700],
  "Baloo Chettan 2": [1.078, 0.392, 700],
  "Baloo Da 2": [1.095, 0.589, 700],
  "Baloo Bhai 2": [1.078, 0.544, 700],
  "Anek Gurmukhi": [0.75, 0.45, 700],
  "Ma Shan Zheng": [0.88, 0.12, 400],
  "ZCOOL KuaiLe": [0.88, 0.12, 400],
  "Noto Sans SC": [1.16, 0.288, 700],
  "Noto Sans KR": [1.16, 0.288, 700],
  "Black Han Sans": [0.79, 0.21, 400],
  "Noto Sans JP": [1.16, 0.288, 700],
  "Kaisei Tokumin": [1.16, 0.288, 400],
  "Noto Sans Thai": [1.061, 0.45, 600],
  Mitr: [1.15, 0.42, 600],
  Charm: [1.115, Math.LOG10E, 700],
  "Noto Sans Sinhala": [1.011, 0.293, 600],
  "Abhaya Libre": [0.84, 0.34, 800],
  "Reem Kufi": [1.1, 0.4, 700],
  "Aref Ruqaa": [1.221, 0.244, 700],
  Lalezar: [0.979, 0.588, 400],
  Lora: [1.006, 0.274, 600],
  "Dancing Script": [0.92, 0.28, 700],
  "Space Grotesk": [0.984, 0.292, 600],
  "Gajraj One": [1.065, 0.4, 400],
  Jaini: [1.048, 0.266, 400],
  Ranga: [1, 0.463, 700],
  Tillana: [1.158, 0.484, 800],
  Khand: [1.05, 0.479, 700],
  Alkatra: [1.095, 0.589, 700],
  Atma: [1.101, 0.518, 700],
  Mogra: [0.75, 0.25, 400],
  "Kumar One": [1.137, 0.642, 400],
  Coiny: [0.75, 0.25, 400],
  Langar: [0.739, 0.2, 400],
  Gulzar: [1.5, 1.2, 400],
  Rakkas: [1.046, 0.445, 400],
} as const;
export type FaceName = keyof typeof FACES;

// shapes a photo is cut to
export const CUT = {
  round: "M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0Z",
  arch: "M0 100V33C0 20 12 15 23 13.5C24 7.5 38 4 50 0C62 4 76 7.5 77 13.5C88 15 100 20 100 33V100Z",
  door: "M0 100V45C0 18 22 0 50 0C78 0 100 18 100 45V100Z",
  soft: "M0 8C0 3 3 0 8 0H92C97 0 100 3 100 8V92C100 97 97 100 92 100H8C3 100 0 97 0 92Z",
  plain: "M0 0H100V100H0Z",
};

// whether any of an outline shows: one wholly past an edge is left out
const onPage = ({ at, to }: Ink[number], w: number, h: number) => {
  const ends = [at, ...to.map((c) => c[2])];
  const some = (is: (p: Pt) => boolean) => ends.some(is);
  return (
    some(([x]) => x > 0) && some(([x]) => x < w) && some(([, y]) => y > 0) && some(([, y]) => y < h)
  );
};

// a finished card as ops: the page first, then every layer from back to front
export function card(w: number, h: number, background: Fill) {
  const ops: Op[] = [{ op: "update", id: "page", props: { w, h, background } }];
  let [parent, n] = ["page", 0];
  const add = (type: "path" | "text" | "image" | "group", name: string, props: More) => {
    const id = `tmp_${++n}`;
    ops.push({ op: "create", id, type, parentId: parent, props: { name, ...props } } as Op);
    return id;
  };
  const draw = (name: string, ink: Ink | string, fill: Fill | null, more: More = {}) =>
    add("path", name, {
      d: typeof ink === "string" ? ink : path(ink),
      ...(fill && { fill }),
      ...more,
    });
  // layers that belong together move together
  const group = (name: string, make: () => void) => {
    const outer = parent;
    parent = add("group", name, { x: 0, y: 0, w, h });
    make();
    parent = outer;
  };
  return {
    ops,
    draw,
    group,
    // a picture of several colours, as a group that can be recoloured piece by piece
    art: (name: string, paint: Paint, at: Parameters<typeof put>[1] = {}) =>
      group(name, () => {
        for (const [fill, ink] of paint) {
          const seen = put(ink, at).filter((o) => onPage(o, w, h));
          if (!seen.length) continue;
          const [top = "", foot] = fill.split(">");
          draw("Shape", seen, foot ? { colors: [top, foot], angle: 180 } : top);
        }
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
    // a place for somebody's own photo, cut to a shape from a 100 by 100 box
    photo: (who: string, [x, y, pw, ph]: number[], mask: string, ground: Fill, more: More = {}) => {
      draw("Behind the photo", mask, ground, { x, y, w: pw, h: ph, viewBox: [100, 100] });
      return add("image", "Your photo", {
        ...{ x, y, w: pw, h: ph, asset: `/templates/people/${who}.webp`, fit: "crop", mask },
        ...{ crop: { x: 0.5, y: 0.2, zoom: 1 }, ...more },
      });
    },
    picture: (name: string, asset: string, [x, y, pw, ph]: number[], more: More = {}) =>
      add("image", name, { x, y, w: pw, h: ph, asset, fit: "fill", ...more }),
    // a thing with nothing behind it, by its middle and its width; its shadow falls from its own edge
    cut: (name: string, file: keyof typeof CUTS, [x, y]: Pt, width: number, more: More = {}) => {
      const [pw, ph] = CUTS[file];
      const tall = Math.round((width * ph) / pw);
      return add("image", name, {
        ...{ x: Math.round(x - width / 2), y: Math.round(y - tall / 2), w: width, h: tall },
        ...{ asset: `/templates/cut/${file}.webp`, fit: "fit", ...more },
      });
    },
    // a whole photo filling a box; focus is the point of it kept in view and how far in
    scene: (
      name: string,
      file: keyof typeof PHOTOS,
      [x, y, pw, ph]: number[],
      [fx, fy, zoom]: [x: number, y: number, zoom: number] = [0.5, 0.5, 1],
      more: More = {},
    ) =>
      add("image", name, {
        ...{ x, y, w: pw, h: ph, asset: `/templates/photos/${file}.webp`, fit: "crop" },
        ...{ crop: { x: fx, y: fy, zoom }, ...more },
      }),
    // a surface over all that is drawn so far
    surface: (kind: "grain" | "paper", opacity: number, blend = "overlay") =>
      add("image", kind === "grain" ? "Film grain" : "Paper", {
        ...{ x: 0, y: 0, w, h, asset: `/templates/${kind}.webp`, fit: "fill" },
        ...{ opacity, blend, locked: true },
      }),
  };
}
export type Card = ReturnType<typeof card>;
