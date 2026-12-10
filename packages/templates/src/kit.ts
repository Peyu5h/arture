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
} as const;

type Box = { x: number; y: number; w: number; h: number; rotation?: number; opacity?: number };
type Shape = Box & { fill?: string; stroke?: string; strokeWidth?: number; name?: string };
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
    fills: s.fill ? [{ t: "solid", color: s.fill }] : [],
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
