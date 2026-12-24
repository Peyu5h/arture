import { type Engine, fitRect, pageBox, sourceSize } from "@arture/engine";
import { isCutout, type NodeOf } from "@arture/schema";
import { images } from "@/lib/images";
import { sample } from "@/lib/pixels";
import { isPhoto } from "./edit-image";
import { toPage } from "./readable";
import { drawThumbnail } from "./thumbnail";

const WHITE = 236;
// a grid of white product shots is a layout of its own
const FEW = 2;

// designs whose photo would not be cut out: asking for it again gets nowhere
export const uncut = new WeakSet<Engine>();

const photosOf = (engine: Engine, pageId: string) =>
  engine.store.descendants(pageId).flatMap((id) => {
    const n = engine.store.get(id)!;
    return n.type === "image" && n.visible && isPhoto(n) ? [n] : [];
  });
const called = (n: NodeOf<"image">) => (n.name ? `"${n.name}"` : "a photo");

// a cut-out was asked for and every photo still has its background
export function missingCutout(engine: Engine, pageId: string) {
  const photos = photosOf(engine, pageId);
  if (uncut.has(engine) || photos.some(isCutout)) return [];
  const main = photos.sort((a, b) => b.w * b.h - a.w * a.h)[0];
  return main
    ? [
        {
          id: main.id,
          severity: "error" as const,
          fix: "edit_photo",
          message: `the user asked for the photo without its background and ${called(main)} still has it; a mask only crops, edit_photo cutout removes it`,
        },
      ]
    : [];
}

const HERO = 0.6;
// the one thing a page is about, cut out and then left small in the middle of it
export function smallHero(engine: Engine, pageId: string) {
  const [n, more] = photosOf(engine, pageId);
  if (!n || more || !isCutout(n)) return [];
  const page = engine.store.get(pageId)!;
  const b = pageBox(engine.store, n);
  const share = Math.max(b.w / page.w, b.h / page.h);
  if (share >= HERO) return [];
  const k = (HERO + 0.15) / share;
  return [
    {
      id: n.id,
      severity: "error" as const,
      message: `${called(n)} is what this page is about and looks small; make it about ${Math.round(n.w * k)} by ${Math.round(n.h * k)}, clear of the words or running off an edge`,
    },
  ];
}

// how much of a part of a picture is white, null where there is nothing to see
function white({ data, width, height }: ImageData, x: number, y: number, w: number, h: number) {
  const [left, top] = [Math.max(0, Math.round(x)), Math.max(0, Math.round(y))];
  const [right, bottom] = [Math.min(width, Math.round(x + w)), Math.min(height, Math.round(y + h))];
  let [all, light] = [0, 0];
  for (let py = top; py < bottom; py++)
    for (let px = left; px < right; px++) {
      const i = (py * width + px) * 4;
      all++;
      if (Math.min(data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!) >= WHITE) light++;
    }
  return all ? light / all : null;
}
type Box = [x: number, y: number, w: number, h: number];
// the four sides of a box, `t` thick, inside it or just outside
const sides = ([x, y, w, h]: Box, t: number, out: boolean): Box[] => [
  [x, out ? y - t : y, w, t],
  [x, out ? y + h : y + h - t, w, t],
  [out ? x - t : x, y, t, h],
  [out ? x + w : x + w - t, y, t, h],
];

function onStudioWhite(n: NodeOf<"image">) {
  const src = images.get(n.asset);
  const pixels = src && sample(src, 160);
  if (!pixels) return false;
  const { w, h } = sourceSize(src);
  const { sx, sy, sw, sh } = fitRect(w, h, n.w, n.h, n.fit, n.crop);
  const k = pixels.width / w;
  const shown: Box = [sx * k, sy * k, sw * k, sh * k];
  // the subject may touch an edge or two
  const seen = sides(shown, 4, false).map((s) => white(pixels, ...s) ?? 0);
  return seen.reduce((a, b) => a + b, 0) / 4 > 0.65;
}

// product shots whose white studio shows as a box on a page of another colour. `drawn` is the page
export function whiteBoxes(engine: Engine, pageId: string, drawn: HTMLCanvasElement) {
  const page = engine.store.get(pageId)!;
  const zoom = drawn.width / page.w;
  const paper = sample(drawn, Math.max(drawn.width, drawn.height));
  if (!paper) return [];
  const found = photosOf(engine, pageId).flatMap((n) => {
    if (n.blend || !onStudioWhite(n)) return [];
    const b = pageBox(engine.store, n);
    const box: Box = [b.x * zoom, b.y * zoom, b.w * zoom, b.h * zoom];
    const around = sides(box, 6, true).filter((s) => (white(paper, ...s) ?? 1) < 0.5);
    // on two sides or fewer it is a field of white that runs off the page or meets another
    return around.length > 2 ? [n] : [];
  });
  if (found.length > FEW) return [];
  return found.map((n) => ({
    id: n.id,
    severity: "error" as const,
    ...(!uncut.has(engine) && { fix: "edit_photo" }),
    message: `the white studio background of ${called(n)} shows as a box here, a mask does not hide it; ${uncut.has(engine) ? "put it on white or choose another photo" : "edit_photo cutout removes it"}`,
  }));
}

const POINTS = 40;
// a part of a cut-out this close to what is behind it, of 255 in every channel, cannot be made out
const ALIKE = 40;
const LOST = 0.45;

// cut-outs that sink into the page, such as a dark plant on black: the page with and without them
export function sunkCutouts(engine: Engine, pageId: string, drawn: HTMLCanvasElement) {
  const zoom = drawn.width / engine.store.get(pageId)!.w;
  const side = Math.max(drawn.width, drawn.height);
  return photosOf(engine, pageId).flatMap((n) => {
    if (n.blend || n.opacity < 0.5 || !isCutout(n)) return [];
    const src = images.get(n.asset);
    const own = src && sample(src, 200);
    const canvas = document.createElement("canvas");
    drawThumbnail(engine, pageId, canvas, side, new Map([[n.id, { visible: false }]]));
    const [on, off] = [sample(drawn, side), sample(canvas, side)];
    if (!own || !on || !off) return [];
    const { w, h } = sourceSize(src);
    const at = fitRect(w, h, n.w, n.h, n.fit, n.crop);
    const pixel = toPage(engine, n, zoom);
    let [seen, lost] = [0, 0];
    for (let i = 0; i < POINTS ** 2; i++) {
      const [u, v] = [((i % POINTS) + 0.5) / POINTS, (Math.floor(i / POINTS) + 0.5) / POINTS];
      const ox = Math.floor(((at.sx + at.sw * u) / w) * own.width);
      const oy = Math.floor(((at.sy + at.sh * v) / h) * own.height);
      if ((own.data[(oy * own.width + ox) * 4 + 3] ?? 0) < 200) continue;
      const [x, y] = pixel(at.dx + at.dw * u, at.dy + at.dh * v).map(Math.floor) as [
        number,
        number,
      ];
      if (x < 0 || y < 0 || x >= on.width || y >= on.height) continue;
      const p = (y * on.width + x) * 4;
      seen++;
      if ([p, p + 1, p + 2].every((c) => Math.abs(on.data[c]! - off.data[c]!) < ALIKE)) lost++;
    }
    if (seen && lost / seen < LOST) return [];
    return [
      {
        id: n.id,
        severity: "error" as const,
        message: seen
          ? `${called(n)} sinks into what is behind it; give the page a colour it stands out from, or brighten it with adjust`
          : `nothing of ${called(n)} is in view; look at it by id and give crop its subject`,
      },
    ];
  });
}
