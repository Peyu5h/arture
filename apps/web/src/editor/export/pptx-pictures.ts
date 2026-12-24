import {
  adjustFilter,
  type DocStore,
  drawLocal,
  fitRect,
  renderPage,
  setFont,
  sourceSize,
} from "@arture/engine";
import type { Node, NodeOf, TextRun } from "@arture/schema";
import { fontFiles } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { seeThrough } from "@/lib/pixels";
import { pathSegs, pieces, type Seg } from "./path";
import { fonts } from "./pdf-text";
import type { Box } from "./pptx-shape";
import type { TextTools } from "./pptx-text";

export type Picture = { bytes: Uint8Array; type: "png" | "jpeg" };
export type Placed = { picture: Picture; box: Box };
type Size = { w: number; h: number };
// what only a browser can do for the export; tests bring their own
export type Tools = TextTools & {
  measure: CanvasRenderingContext2D;
  // a photo's own pixels with its tones, and the part of them that shows
  photo(n: NodeOf<"image">): Promise<(Size & { picture: Picture }) | null>;
  // a layer as the canvas draws it, in its own space, or cut to a frame and in the frame's space
  layer(n: Node, frame?: Size): Promise<Placed | null>;
  // a layer mixed with what is under it, in the page's space
  mixed(n: Node): Promise<Placed | null>;
  // how to write a filled path for a program that fills by the even-odd rule
  fills(n: NodeOf<"path">): "whole" | "apart" | null;
};

// drawn at twice the page's size, so slides stay sharp on large screens
const SCALE = 2;
const MOST = 3840;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c.getContext("2d", { willReadFrequently: true })!;
}

// see-through pictures as png, the rest as jpeg
async function save({ canvas: c }: CanvasRenderingContext2D, clear: boolean): Promise<Picture> {
  const type = clear ? "png" : "jpeg";
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, `image/${type}`, 0.92));
  if (!blob) throw new Error("could not draw a layer");
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type };
}

const pixels = (ctx: CanvasRenderingContext2D) =>
  ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);

// only the part of a canvas that has something on it, down to the faintest edge of a shadow
async function trimmed(ctx: CanvasRenderingContext2D) {
  const { data, width, height } = pixels(ctx);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let i = 3; i < data.length; i += 4) {
    if (!data[i]) continue;
    const x = (i >> 2) % width;
    if (x < left) left = x;
    if (x > right) right = x;
    bottom = Math.floor(i / 4 / width);
    top = Math.min(top, bottom);
  }
  if (right < 0) return null;
  const part = canvas(right - left + 1, bottom - top + 1);
  part.drawImage(ctx.canvas, -left, -top);
  const picture = await save(part, seeThrough(pixels(part)));
  return { picture, x: left, y: top, w: part.canvas.width, h: part.canvas.height };
}

// how far a layer can draw outside its box
function margin(n: Node) {
  let m = n.type === "text" ? Math.max(...n.runs.map((r) => r.size)) : 0;
  if ("strokes" in n) for (const s of n.strokes ?? []) m = Math.max(m, s.width);
  for (const e of n.effects ?? [])
    m += e.t === "shadow" ? e.blur * 1.5 + Math.max(Math.abs(e.x), Math.abs(e.y)) : e.r * 3;
  return Math.ceil(m);
}

async function region(b: Box, draw: (ctx: CanvasRenderingContext2D, k: number) => void) {
  const k = Math.min(SCALE, MOST / b.w, MOST / b.h);
  const ctx = canvas(b.w * k, b.h * k);
  ctx.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
  draw(ctx, k);
  const out = await trimmed(ctx);
  if (!out) return null;
  const box = { x: b.x + out.x / k, y: b.y + out.y / k, w: out.w / k, h: out.h / k };
  return { picture: out.picture, box };
}

function around(n: Node, x: number, y: number): Box {
  const a = (n.rotation * Math.PI) / 180;
  const [w, h] = [n.w + 2 * margin(n), n.h + 2 * margin(n)];
  const bw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
  const bh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
  return { x: x + n.w / 2 - bw / 2, y: y + n.h / 2 - bh / 2, w: bw, h: bh };
}

function within(b: Box, w: number, h: number): Box | null {
  const [x, y] = [Math.max(0, Math.floor(b.x)), Math.max(0, Math.floor(b.y))];
  const [r, d] = [Math.min(w, Math.ceil(b.x + b.w)), Math.min(h, Math.ceil(b.y + b.h))];
  return r > x && d > y ? { x, y, w: r - x, h: d - y } : null;
}

function traced(segs: Seg[]) {
  const p = new Path2D();
  for (const { c, p: v } of segs) {
    if (c === "M") p.moveTo(v[0]!, v[1]!);
    else if (c === "L") p.lineTo(v[0]!, v[1]!);
    else if (c === "C") p.bezierCurveTo(...(v as [number, number, number, number, number, number]));
    else p.closePath();
  }
  return p;
}

export function browserTools(store: DocStore): Tools {
  const measure = canvas(1, 1);
  const photos = new Map<string, ReturnType<Tools["photo"]>>();

  // the page with some layers left out, on a canvas that covers only part of it
  const page = (pageId: string, b: Box, k: number, preview: Map<string, Partial<Node>>) => {
    const ctx = canvas(b.w * k, b.h * k);
    renderPage(ctx, store, pageId, { x: b.x, y: b.y, zoom: k, dpr: 1 }, preview, images.get);
    return pixels(ctx);
  };

  return {
    measure,
    descent(run: TextRun) {
      setFont(measure, run);
      return measure.measureText("Hg").fontBoundingBoxDescent;
    },
    async weights(run) {
      const [file] = fontFiles(run.font, run.weight, !!run.italic);
      if (!file) return null;
      const [from = 400, to = from] = file.weight.split(" ").map(Number);
      if (from === to) return [from, to];
      // the list says 100 to 900 for all of them, the file knows better
      const axis = (await fonts(run.font, 400, !!run.italic, ""))[0]?.variationAxes.wght;
      return axis ? [Math.max(from, axis.min), Math.min(to, axis.max)] : [from, to];
    },
    photo(n) {
      const src = images.get(n.asset);
      const size = src ? sourceSize(src) : { w: 0, h: 0 };
      if (!src || !size.w || !size.h) return Promise.resolve(null);
      const r = fitRect(size.w, size.h, n.w, n.h, n.fit, n.crop);
      // drawings stay sharp at any size, photos are never made larger than they are
      const most = /\.svg($|\?)/.test(n.asset) ? 8 : 1;
      const need = SCALE * Math.max(r.dw / r.sw, r.dh / r.sh);
      const k = Math.min(most, need, MOST / size.w, MOST / size.h);
      const tones = adjustFilter(n.adjust);
      const key = `${n.asset} ${tones} ${k.toFixed(2)}`;
      let hit = photos.get(key);
      if (!hit) {
        const ctx = canvas(size.w * k, size.h * k);
        if (tones) ctx.filter = tones;
        ctx.drawImage(src, 0, 0, ctx.canvas.width, ctx.canvas.height);
        hit = save(ctx, seeThrough(pixels(ctx))).then((picture) => ({ picture, ...size }));
        photos.set(key, hit);
      }
      return hit;
    },
    async layer(n, frame) {
      const alone = { ...n, opacity: 1 } as Node;
      if (!frame) {
        const m = margin(n);
        const b = { x: -m, y: -m, w: n.w + 2 * m, h: n.h + 2 * m };
        return region(b, (ctx) => drawLocal(ctx, store, alone, new Map(), images.get));
      }
      const b = within(around(n, n.x, n.y), frame.w, frame.h);
      if (!b) return null;
      return region(b, (ctx) => {
        ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
        ctx.rotate((n.rotation * Math.PI) / 180);
        ctx.translate(-n.w / 2, -n.h / 2);
        drawLocal(ctx, store, alone, new Map(), images.get);
      });
    },
    async mixed(n) {
      const at = store.absolute(n.id);
      const b = at.page && within(around(n, at.x, at.y), at.page.w, at.page.h);
      if (!at.page || !b) return null;
      const hidden = { visible: false } as const;
      const [above, others] = [new Map<string, Partial<Node>>(), new Map<string, Partial<Node>>()];
      others.set(at.page.id, { background: "transparent" } as Partial<Node>);
      for (let cur: Node = n; cur.parentId; cur = store.get(cur.parentId)!) {
        const row = store.childIds(cur.parentId);
        for (const [i, id] of row.entries()) {
          if (i > row.indexOf(cur.id)) above.set(id, hidden);
          if (id !== cur.id) others.set(id, hidden);
        }
        if (cur !== n) others.set(cur.id, { fills: [], strokes: [], effects: [] } as Partial<Node>);
      }
      return region(b, (ctx, k) => {
        const over = page(at.page!.id, b, k, above);
        const under = page(at.page!.id, b, k, new Map([...above, [n.id, hidden]]));
        const own = page(at.page!.id, b, k, others);
        // the colour that, laid over what is under it, gives what the canvas shows
        for (let i = 0; i < own.data.length; i += 4) {
          const a = own.data[i + 3]! / 255;
          for (let c = i; a && c < i + 3; c++)
            own.data[c] = (over.data[c]! - (1 - a) * under.data[c]!) / a;
        }
        ctx.putImageData(own, 0, 0);
      });
    },
    fills(n) {
      const [w, h] = n.viewBox ?? [n.w, n.h];
      const drawn = (paths: Path2D[], rule: CanvasFillRule) => {
        const ctx = canvas(160, 160);
        ctx.scale(160 / w, 160 / h);
        for (const p of paths) ctx.fill(p, rule);
        return pixels(ctx).data;
      };
      const all = [new Path2D(n.d)];
      const want = drawn(all, n.fillRule);
      const same = (paths: Path2D[]) =>
        drawn(paths, "evenodd").filter((v, i) => i % 4 === 3 && Math.abs(v - want[i]!) > 96)
          .length < 8;
      if (same(all)) return "whole";
      return same(pieces(pathSegs(n.d)).map(traced)) ? "apart" : null;
    },
  };
}
