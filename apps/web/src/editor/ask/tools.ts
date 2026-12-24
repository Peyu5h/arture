import { drawChart, FindPhotos, type Host, liveBatch, runTool as run } from "@arture/ai-client";
import { SHAPES } from "@arture/assets";
import type { Engine } from "@arture/engine";
import { FindElements } from "@arture/schema";
import { PAIRINGS } from "@arture/templates";
import { z } from "zod";
import { ensureFont } from "@/lib/font-catalogue";
import { findShapes } from "@/lib/library-search";
import { keepPhoto, searchPhotos } from "@/lib/stock";
import type { Photo } from "@/server/photos-schema";
import { measureContext } from "../design-check";
import { agentEdit } from "../photo-tools";
import { swapAsset } from "../upload";
import { jpeg, look, searched, soon, type Work } from "./look";

// photos the agent has been shown, under the short ids it places them by
const shown = new Map<string, Photo>();
const SHEET = 9;

// tools measure text with the same canvas layout the editor draws
export function host(mine?: ReadonlySet<string>): Host {
  return { measure: measureContext(), photo: (id) => shown.get(id)?.full, mine };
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
  if (name === "find_elements") return findElements(input);
  if (name === "find_photos") {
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

// one call at a time, in the order the agent made them, so a look sees the edit before it
export function inOrder() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>) => {
    const next = last.then(work).catch((e: unknown) => ({ ok: false as const, error: String(e) }));
    last = next;
    return next;
  };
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

// by meaning as well as by name; the words alone when the server cannot say
async function findElements(input: unknown) {
  const q = FindElements.safeParse(input);
  if (!q.success) return { ok: false as const, error: q.error.message };
  const names = await findShapes(q.data.query, q.data.limit ?? 8);
  const shapes = names.flatMap((name) => SHAPES.filter((s) => s.name === name));
  return { ok: true as const, shapes: shapes.map(({ name, cat, use }) => ({ name, cat, use })) };
}

export async function findPhotos(input: unknown) {
  const q = FindPhotos.safeParse(input);
  if (!q.success) return { ok: false as const, error: q.error.message };
  const { query, shape } = q.data;
  const found = await searchPhotos(query).catch(() => null);
  if (!found?.photos.length)
    return { ok: false as const, error: `no photos for "${query}"; try plainer words` };
  const fits = (p: Photo) => {
    const r = p.w / p.h;
    return shape === "tall" ? r < 0.95 : shape === "wide" ? r > 1.05 : true;
  };
  // the asked shape first, but a great photo can always be cropped
  const ranked = [...found.photos.filter(fits), ...found.photos.filter((p) => !fits(p))];
  const thumbs = await Promise.all(
    ranked.slice(0, SHEET + 3).map(async (p) => ({ p, img: await soon(load(p.thumb), 6000) })),
  );
  // a photo that cannot be drawn here could not be exported either
  const ok = thumbs
    .filter((t): t is { p: Photo; img: HTMLImageElement } => !!t.img)
    .slice(0, SHEET);
  if (!ok.length) return { ok: false as const, error: "photos could not load; design without one" };
  for (const { p } of ok) shown.set(`${p.provider}-${p.id}`, p);
  return {
    ok: true as const,
    photos: ok.map(({ p }, i) => ({
      n: i + 1,
      id: `${p.provider}-${p.id}`,
      about: p.alt.slice(0, 90),
      w: p.w,
      h: p.h,
      by: p.author,
    })),
    image: jpeg(sheet(ok.map((t) => t.img))),
    thumbs: ok.map(({ p }) => p.thumb),
  };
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
  for (const p of shown.values()) {
    if (!used.has(p.full)) continue;
    const { url, error } = await keepPhoto(p);
    if (!error && url !== p.full) swapAsset(engine, p.full, url);
  }
}
