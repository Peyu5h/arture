import type { NewLayer } from "@arture/photo";
import { EllipseNode, type Gradient, type NodeOf, RectNode, TextNode } from "@arture/schema";
import { FONTS } from "@arture/templates";
import { fitText } from "@/editor/text/fit";

// sample pictures that come with the app, from pexels.com, by their size
const PHOTOS = {
  boardwalk: [900, 1600],
  shore: [900, 1600],
  boards: [900, 1600],
  picnic: [900, 1600],
  pier: [900, 1600],
  plants: [900, 1600],
  window: [900, 1600],
  watering: [900, 1600],
  roots: [900, 1600],
  beams: [900, 1600],
  stage: [900, 1600],
  crowd: [900, 1600],
  headphones: [1600, 900],
  side: [1600, 900],
  case: [1600, 900],
  books: [1600, 900],
  fjord: [1600, 900],
  boats: [1600, 900],
  cabins: [1600, 900],
  mug: [1600, 900],
  tent: [1600, 900],
  aurora: [1600, 900],
  forest: [1200, 1200],
  "kitchen-before": [1080, 1350],
  kitchen: [1080, 1350],
  lens: [1080, 1350],
} as const;
export type PhotoName = keyof typeof PHOTOS;

type Box = [x: number, y: number, w: number, h: number];
type More = Partial<Pick<NewLayer, "name" | "opacity" | "blend" | "rotation" | "develop">>;
export type Made = {
  size: [w: number, h: number];
  // built once the letters are there, from the lowest up
  layers: () => NewLayer[];
};

const BARE = { id: "node", parentId: null, index: "a0", x: 0, y: 0 };
const placed = ([x, y, w, h]: Box) => ({ x, y, w, h, size: [w, h] as [number, number] });

// a picture that fills its box, looked at round a point of it (0 to 1)
type Look = More & { at?: [x: number, y: number]; zoom?: number };
function filling(name: PhotoName, [x, y, w, h]: Box, { at = [0.5, 0.5], zoom = 1, ...more }: Look) {
  const [pw, ph] = PHOTOS[name];
  const k = Math.max(w / pw, h / ph) * zoom;
  const to = (from: number, side: number, whole: number, part: number) =>
    from + Math.min(0, Math.max(side - whole, side / 2 - whole * part));
  return {
    type: "picture",
    name: "Photo",
    asset: `/assets/videos/${name}.webp`,
    x: to(x, w, pw * k, at[0]),
    y: to(y, h, ph * k, at[1]),
    w: pw * k,
    h: ph * k,
    size: [pw, ph],
    ...more,
  } satisfies NewLayer;
}

export const ground = (fill: string | Gradient): NewLayer => ({
  type: "fill",
  name: "Background",
  fill,
  locked: true,
});
// over the whole of it: nothing holds it in
export const whole = (name: PhotoName, size: Made["size"], look: Look = {}): NewLayer =>
  filling(name, [0, 0, ...size], look);

// anywhere, with nothing to hold it in
export const loose = (name: PhotoName, at: Box, look: Look = {}): NewLayer =>
  filling(name, at, look);

type Edge = { radius?: number; line?: [color: string, width: number] };
export function box(
  at: Box,
  color: string | Gradient,
  { radius, line, ...more }: Edge & More = {},
): NewLayer {
  const paint = typeof color === "string" ? { t: "solid", color } : color;
  const node = RectNode.parse({
    ...BARE,
    type: "rect",
    w: at[2],
    h: at[3],
    fills: [paint],
    radius,
    strokes: line && [{ paint: { t: "solid", color: line[0] }, width: line[1], align: "inside" }],
  });
  return { type: "node", name: "Shape", node, ...placed(at), ...more };
}
export function oval(at: Box, color: string, more: More = {}): NewLayer {
  const fills = [{ t: "solid", color }];
  const node = EllipseNode.parse({ ...BARE, type: "ellipse", w: at[2], h: at[3], fills });
  return { type: "node", name: "Circle", node, ...placed(at), ...more };
}
// turned about the middle of its frame, not its own
function turned<T extends { x: number; y: number; w: number; h: number }>(
  l: T,
  [x, y, w, h]: Box,
  rotation = 0,
) {
  const a = (rotation * Math.PI) / 180;
  const [fx, fy] = [x + w / 2, y + h / 2];
  const [dx, dy] = [l.x + l.w / 2 - fx, l.y + l.h / 2 - fy];
  return {
    ...l,
    rotation,
    x: fx + dx * Math.cos(a) - dy * Math.sin(a) - l.w / 2,
    y: fy + dx * Math.sin(a) + dy * Math.cos(a) - l.h / 2,
  };
}
// the edge of a frame is a hair wider than what it shows, so it takes the colour around it
type Framed = Look & Pick<Edge, "radius"> & { round?: boolean; edge?: string };
// a picture in a frame: the shape under it is what shows of it
export const framed = (
  name: PhotoName,
  at: Box,
  { radius, rotation, round, edge = "#c9c5bb", ...look }: Framed = {},
): NewLayer[] => [
  {
    ...(round ? oval(at, edge, { rotation }) : box(at, edge, { radius, rotation })),
    name: "Frame",
  },
  { ...turned(filling(name, at, look), at, rotation), clip: true },
];
// makes room for words on a picture, darkest at one end
export const shade = (at: Box, color: string, angle: number, strength = "cc"): NewLayer =>
  box(
    at,
    {
      t: "linear",
      angle,
      stops: [
        { o: 0, c: `${color}00` },
        { o: 1, c: `${color}${strength}` },
      ],
    },
    { name: "Shade" },
  );

type Say = {
  at: [x: number, y: number];
  // lines break inside this; without it each line is as long as it is
  w?: number;
  size: number;
  font?: keyof typeof FONTS;
  weight?: number;
  color: string;
  align?: "left" | "center" | "right";
  line?: number;
  // between the letters, in parts of their size
  space?: number;
  italic?: boolean;
  // where "at" is, from the top of the words
  from?: "top" | "middle" | "bottom";
} & More;
export function words(text: string, q: Say): NewLayer {
  const {
    at,
    w,
    size,
    font = "sans",
    weight,
    color,
    align = "left",
    line = 1.1,
    space,
    italic,
    from,
    ...more
  } = q;
  const { family, weight: usual } = FONTS[font];
  const run = {
    text,
    font: family,
    weight: weight ?? usual,
    size,
    color,
    ...(italic && { italic }),
    ...(space && { spacing: space * size }),
  };
  const plain = TextNode.parse({
    ...BARE,
    type: "text",
    w: w ?? 1,
    h: 1,
    runs: [run],
    align,
    lineHeight: line,
    autoSize: w ? "height" : "width",
  });
  const node = { ...plain, ...fitText(plain) } as NodeOf<"text">;
  const back = align === "center" ? 0.5 : align === "right" ? 1 : 0;
  const up = from === "middle" ? 0.5 : from === "bottom" ? 1 : 0;
  const x = at[0] - node.w * back;
  return {
    type: "node",
    name: text.split("\n")[0]!.slice(0, 40),
    node,
    ...placed([x, at[1] - node.h * up, node.w, node.h]),
    ...more,
  };
}
