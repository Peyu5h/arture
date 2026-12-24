import { FindPhotos, type Host, issuesOf, runTool as run } from "@arture/ai-client";
import type { Engine } from "@arture/engine";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { keepPhoto, searchPhotos } from "@/lib/stock";
import type { Photo } from "@/server/photos-schema";
import { measureContext } from "../design-check";
import { drawThumbnail } from "../thumbnail";
import { swapAsset } from "../upload";

// photos the agent has been shown, under the short ids it places them by
const shown = new Map<string, Photo>();
const SHEET = 9;
const LOOK = 1100;

// tools measure text with the same canvas layout the editor draws
export function host(mine?: ReadonlySet<string>): Host {
  return { measure: measureContext(), photo: (id) => shown.get(id)?.full, mine };
}

export function runTool(engine: Engine, pageId: string, name: string, input: unknown) {
  return run(engine, pageId, name, input, host());
}

// tools that wait for pictures or the network
export function runSlow(engine: Engine, pageId: string, name: string, input: unknown) {
  if (name === "look") return look(engine, pageId);
  if (name === "find_photos") return findPhotos(input);
  return null;
}

const soon = <T>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<undefined>((r) => setTimeout(r, ms))]);
const jpeg = (c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.85);

export async function look(engine: Engine, pageId: string) {
  const runs = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
  await soon(
    Promise.all([
      images.ready(engine),
      ensureScripts(runs.map((r) => r.text)),
      ...[...new Set(runs.map((r) => r.font))].map(ensureFont),
    ]),
    12_000,
  );
  const canvas = document.createElement("canvas");
  if (!drawThumbnail(engine, pageId, canvas, LOOK))
    return { ok: false as const, error: "no page is open" };
  return {
    ok: true as const,
    image: jpeg(canvas),
    issues: issuesOf(engine, pageId, host().measure),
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

async function findPhotos(input: unknown) {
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
