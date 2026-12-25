import { drawChart, FindPhotos, type Host, liveBatch, runTool as run } from "@arture/ai-client";
import type { Engine } from "@arture/engine";
import { FindElements } from "@arture/schema";
import { PAIRINGS } from "@arture/templates";
import { z } from "zod";
import { ensureFont } from "@/lib/font-catalogue";
import { drawingOf, findDrawings } from "@/lib/library-search";
import { pickPhotos, readPhoto } from "@/lib/read-photo";
import { keepPhoto, searchPhotos } from "@/lib/stock";
import type { Photo } from "@/server/photos-schema";
import { measureContext } from "../design-check";
import { agentEdit } from "../photo-tools";
import { swapAsset, sync } from "../upload";
import { jpeg, look, searched, soon, type Work } from "./look";

// photos the agent has been shown, under the short ids it places them by
const shown = new Map<string, Photo>();
const SHEET = 9;
// pictures of theirs, by the ids they were announced with
const lent = new Map<string, string>();
export const lend = (id: string, asset: string) => void lent.set(id, asset);

// tools measure text with the same canvas layout the editor draws
export function host(mine?: ReadonlySet<string>): Host {
  return {
    measure: measureContext(),
    photo: (id) => shown.get(id)?.full ?? lent.get(id),
    drawing: drawingOf,
    mine,
  };
}

export function runTool(engine: Engine, pageId: string, name: string, input: unknown) {
  return run(engine, pageId, name, input, host());
}

type Call = { name: string; input: unknown };

// one call of the agent, start to finish: waits for pictures, the network, and the typefaces it
// is about to measure
export async function perform(
  engine: Engine,
  pageId: string,
  { name, input }: Call,
  work: Work & { live?: ReturnType<typeof liveBatch> | undefined } = {},
) {
  const { live, mine, brief } = work;
  if (name === "look") return look(engine, pageId, input, work);
  if (name === "edit_photo") return agentEdit(engine, pageId, input);
  if (name === "find_elements") return findElements(engine, pageId, input);
  if (name === "find_photos") {
    // while photos load, nobody looks at a white page
    const ground = work.fresh && FindPhotos.safeParse(input).data?.ground;
    const ops = [{ op: "update", id: pageId, props: { background: ground } }];
    if (ground && !engine.store.childIds(pageId).length)
      run(engine, pageId, "apply_ops", { label: "Page colour", ops }, host(mine));
    const found = await findPhotos(input);
    if (found.ok) searched.add(engine);
    return found;
  }
  await soon(Promise.all(fontsIn(name, input).map(ensureFont)), 6000);
  const at = host(mine);
  if (name === "draw_chart" && brief)
    return drawChart(engine, pageId, input, { brief, measure: at.measure });
  if (name === "apply_ops") return (live ?? liveBatch(engine, pageId, at)).finish(input);
  return run(engine, pageId, name, input, at);
}

const Font = z.object({ props: z.object({ font: z.string() }) });
export function fontsIn(name: string, input: unknown): string[] {
  const { id, ops } = (input ?? {}) as { id?: unknown; ops?: unknown };
  const pair = name === "apply_fonts" && PAIRINGS.find((p) => p.id === id);
  if (pair) return [pair.display.family, pair.text.family];
  if (!Array.isArray(ops)) return [];
  const asked = ops.flatMap((o) => Font.safeParse(o).data?.props.font ?? []);
  return [...new Set(asked)];
}

function load(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function findElements(engine: Engine, pageId: string, input: unknown) {
  const q = FindElements.safeParse(input);
  if (!q.success) return { ok: false as const, error: q.error.message };
  const page = engine.store.get(pageId) ?? { w: 1080, h: 1080 };
  const shapes = await findDrawings(q.data.query, page, q.data.limit);
  const corner = shapes.some((s) => s.use.startsWith("corner"));
  return {
    ok: true as const,
    shapes,
    ...(corner && { note: "corners fit the top left; rotation 90, 180 or 270 for the others" }),
  };
}

export async function findPhotos(input: unknown) {
  const q = FindPhotos.safeParse(input);
  if (!q.success) return { ok: false as const, error: q.error.message };
  const { query, shape } = q.data;
  const ask = (of?: typeof shape) => searchPhotos(query, 1, undefined, of).catch(() => null);
  let found = (await ask(shape))?.photos ?? [];
  // few in this shape: the best of the rest can be cropped
  if (shape && found.length < SHEET) {
    const had = new Set(found.map((p) => p.id));
    found = [...found, ...((await ask())?.photos ?? []).filter((p) => !had.has(p.id))];
  }
  if (!found.length)
    return { ok: false as const, error: `no photos for "${query}"; try plainer words` };
  // a photo that cannot be drawn here could not be exported either
  const loaded = await Promise.all(
    found.slice(0, SHEET + 7).map(async (p) => {
      const img = await soon(load(p.thumb), 6000);
      return img ? [{ ...p, img, read: readPhoto(small(img)) }] : [];
    }),
  );
  const ok = pickPhotos(loaded.flat(), { query, shape }, SHEET);
  if (!ok.length) return { ok: false as const, error: "photos could not load; design without one" };
  for (const { img: _, read: __, ...p } of ok) shown.set(`${p.provider}-${p.id}`, p);
  return {
    ok: true as const,
    photos: ok.map((p, i) => ({
      n: i + 1,
      id: `${p.provider}-${p.id}`,
      about: p.alt.slice(0, 90),
      w: p.w,
      h: p.h,
      by: p.author,
      colours: p.read.colours,
      ...(p.read.room && { room: `${p.read.room.side}, for ${p.read.room.words} words` }),
    })),
    image: jpeg(sheet(ok.map((t) => t.img))),
    thumbs: ok.map((p) => p.thumb),
  };
}

function small(img: HTMLImageElement) {
  const k = 64 / Math.max(img.naturalWidth, img.naturalHeight);
  const [w, h] = [Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)];
  const ctx = new OffscreenCanvas(w, h).getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

// numbered tiles, whole photos, so the agent judges the real framing
function sheet(pics: HTMLImageElement[]) {
  const [cols, size, gap] = [Math.min(3, pics.length), 340, 10];
  const canvas = document.createElement("canvas");
  canvas.width = cols * (size + gap) + gap;
  canvas.height = Math.ceil(pics.length / cols) * (size + gap) + gap;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  pics.forEach((img, i) => {
    const x = gap + (i % cols) * (size + gap);
    const y = gap + Math.floor(i / cols) * (size + gap);
    const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const [w, h] = [img.naturalWidth * k, img.naturalHeight * k];
    ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
    ctx.fillStyle = "#000000";
    ctx.fillRect(x, y, 40, 40);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x + 20, y + 21);
  });
  return canvas;
}

// photos the agent placed from their source, copied into our library in the background
export async function keepPhotos(engine: Engine) {
  const used = new Set(
    [...engine.store.all()].flatMap((n) => (n.type === "image" ? [n.asset] : [])),
  );
  if ([...lent.values()].some((asset) => used.has(asset))) void sync(engine);
  for (const p of shown.values()) {
    if (!used.has(p.full)) continue;
    const { url, error } = await keepPhoto(p);
    if (!error && url !== p.full) swapAsset(engine, p.full, url);
  }
}
