import { SHAPES } from "@arture/assets";
import type { Op } from "@arture/schema";

export const SERIF = "Instrument Serif";
export const SANS = "Geist";

// families every template may use; apps/web registers each under this exact name
export const FONTS = {
  serif: { family: SERIF, weight: 400 },
  sans: { family: SANS, weight: 500 },
  grotesk: { family: "Bricolage Grotesque", weight: 700 },
  soft: { family: "Fraunces", weight: 500 },
  wide: { family: "Syne", weight: 700 },
  poster: { family: "Anton", weight: 400 },
  mono: { family: "JetBrains Mono", weight: 500 },
  luxe: { family: "Playfair Display", weight: 700 },
  garamond: { family: "Cormorant Garamond", weight: 500 },
  clean: { family: "DM Sans", weight: 400 },
  jakarta: { family: "Plus Jakarta Sans", weight: 600 },
  fat: { family: "Abril Fatface", weight: 400 },
  round: { family: "Unbounded", weight: 700 },
  hand: { family: "Caveat", weight: 600 },
  // indian scripts: catalogue families the web app loads on demand
  hindi: { family: "Baloo 2", weight: 700 },
  hindiBanner: { family: "Anek Devanagari", weight: 800 },
  tamil: { family: "Baloo Thambi 2", weight: 700 },
  tamilBanner: { family: "Anek Tamil", weight: 800 },
  telugu: { family: "Baloo Tammudu 2", weight: 700 },
  teluguBanner: { family: "Anek Telugu", weight: 800 },
  kannada: { family: "Baloo Tamma 2", weight: 700 },
  kannadaBanner: { family: "Anek Kannada", weight: 800 },
  malayalam: { family: "Baloo Chettan 2", weight: 700 },
  malayalamBanner: { family: "Anek Malayalam", weight: 800 },
  bengali: { family: "Baloo Da 2", weight: 700 },
  gujarati: { family: "Baloo Bhai 2", weight: 700 },
  punjabi: { family: "Baloo Paaji 2", weight: 700 },
  hindiSerif: { family: "Tiro Devanagari Hindi", weight: 400 },
  hindiSlab: { family: "Rozha One", weight: 400 },
  hindiRetro: { family: "Yatra One", weight: 400 },
  hindiHand: { family: "Kalam", weight: 400 },
  tamilHand: { family: "Kavivanar", weight: 400 },
  tamilSerif: { family: "Tiro Tamil", weight: 400 },
  malayalamText: { family: "Manjari", weight: 400 },
  gujaratiText: { family: "Rasa", weight: 600 },
} as const;

type Box = { x: number; y: number; w: number; h: number; rotation?: number; opacity?: number };
type Shape = Box & {
  fill?: string;
  gradient?: [string, string, number?];
  stroke?: string;
  strokeWidth?: number;
  shadow?: keyof typeof SHADOW;
  name?: string;
};
const SHADOW = {
  soft: { t: "shadow", x: 0, y: 24, blur: 60, color: "#00000033" },
  hard: { t: "shadow", x: 14, y: 14, blur: 0, color: "#111111ff" },
  lift: { t: "shadow", x: 0, y: 8, blur: 18, color: "#00000040" },
} as const;
type Text = Box & {
  text: string;
  size: number;
  color: string;
  font?: keyof typeof FONTS;
  weight?: number;
  italic?: boolean;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  lh?: number;
  spacing?: number;
  name?: string;
};

// builds the create ops for one page; templates are code, not stored json
export function kit(pageId: string) {
  const ops: Op[] = [];
  let n = 0;
  const paint = (s: Shape) => ({
    fills: s.gradient
      ? [
          {
            t: "linear",
            angle: s.gradient[2] ?? 90,
            stops: [
              { o: 0, c: s.gradient[0] },
              { o: 1, c: s.gradient[1] },
            ],
          },
        ]
      : s.fill
        ? [{ t: "solid", color: s.fill }]
        : [],
    ...(s.shadow && { effects: [SHADOW[s.shadow]] }),
    strokes: s.stroke
      ? [{ paint: { t: "solid", color: s.stroke }, width: s.strokeWidth ?? 2, align: "inside" }]
      : [],
  });
  const box = ({ x, y, w, h, rotation = 0, opacity = 1 }: Box) => ({
    x,
    y,
    w,
    h,
    rotation,
    opacity,
  });
  const add = (type: Extract<Op, { op: "create" }>["type"], name: string, props: object) => {
    const id = `tmp_${++n}`;
    ops.push({ op: "create", id, type, parentId: pageId, props: { name, ...props } });
    return id;
  };
  return {
    ops,
    rect: (s: Shape & { radius?: number }) =>
      add("rect", s.name ?? "Rectangle", { ...box(s), ...paint(s), radius: s.radius ?? 0 }),
    ellipse: (s: Shape) => add("ellipse", s.name ?? "Ellipse", { ...box(s), ...paint(s) }),
    path: (s: Shape & { d: string }) =>
      add("path", s.name ?? "Shape", { ...box(s), ...paint(s), d: s.d }),
    // a library shape by name, drawn in its 100 box and scaled to w by h
    shape: (s: Shape & { shape: string }) => {
      const lib = SHAPES.find((x) => x.name === s.shape);
      if (!lib) throw new Error(`unknown shape ${s.shape}`);
      const p = paint(s);
      return add("path", s.name ?? lib.name, {
        ...box(s),
        ...p,
        ...(lib.stroke && {
          fills: [],
          strokes: [
            {
              paint: p.fills[0] ?? { t: "solid", color: s.stroke ?? "#111111" },
              width: s.strokeWidth ?? 4,
            },
          ],
        }),
        d: lib.d,
        viewBox: [100, 100],
        fillRule: lib.evenodd ? "evenodd" : "nonzero",
      });
    },
    text: (t: Text) =>
      add("text", t.name ?? t.text.split("\n")[0]!.slice(0, 24), {
        ...box(t),
        runs: [
          {
            text: t.text,
            font: FONTS[t.font ?? "sans"].family,
            weight: t.weight ?? FONTS[t.font ?? "sans"].weight,
            size: t.size,
            color: t.color,
            italic: t.italic,
            spacing: t.spacing,
          },
        ],
        align: t.align ?? "left",
        valign: t.valign ?? "top",
        lineHeight: t.lh ?? 1.1,
        autoSize: "fixed",
      }),
  };
}

export type Kit = ReturnType<typeof kit>;

type TextProps = Parameters<Kit["text"]>[0];
// shorthand for the many text layers in a template: content, face, [x, y, w, h], size, colour
export function line(
  k: Kit,
  text: string,
  font: keyof typeof FONTS,
  [x, y, w, h]: [number, number, number, number],
  size: number,
  color: string,
  more: Partial<TextProps> = {},
) {
  return k.text({ text, font, x, y, w, h, size, color, ...more });
}
