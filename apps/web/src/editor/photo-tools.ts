import { issuesOf, layerOf } from "@arture/ai-client";
import { type Engine, fitRect, pageBox, renderPage, sourceSize } from "@arture/engine";
import { EditPhoto, isCutout, type Node, type NodeOf } from "@arture/schema";
import { autoFocus } from "@/lib/focus";
import { images } from "@/lib/images";
import { sample, subjectBox } from "@/lib/pixels";
import { measureContext } from "./design-check";
import { editImage, isPhoto } from "./edit-image";
import { uncut } from "./photo-check";

const SIDE = 1100;
const no = (error: string) => ({ ok: false as const, error });
const jpeg = (c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.85);
const part = (v: number) => Math.round(v * 100) / 100;
const boxOf = (n: Node) => [n.x, n.y, n.w, n.h].map(Math.round);

function paper(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext("2d")! };
}

// the finished page round one layer, up to four times life size
function inPlace(engine: Engine, pageId: string, n: Node) {
  const page = engine.store.get(pageId)!;
  const b = pageBox(engine.store, n);
  const room = 10 + Math.max(b.w, b.h) * 0.06;
  const [x, y] = [Math.max(0, b.x - room), Math.max(0, b.y - room)];
  const w = Math.min(page.w, b.x + b.w + room) - x;
  const h = Math.min(page.h, b.y + b.h + room) - y;
  if (w <= 0 || h <= 0) return;
  const zoom = Math.min(4, SIDE / Math.max(w, h));
  const { canvas, ctx } = paper(w * zoom, h * zoom);
  renderPage(ctx, engine.store, pageId, { x, y, zoom, dpr: 1 }, undefined, images.get);
  return jpeg(canvas);
}

// the photo itself, whatever its layer crops away. grey shows where a cut-out is see-through
function whole(n: NodeOf<"image">, src: CanvasImageSource) {
  const { w, h } = sourceSize(src);
  const k = Math.min(1, SIDE / Math.max(w, h));
  const { canvas, ctx } = paper(w * k, h * k);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  const small = isCutout(n) ? sample(src, 200) : null;
  const cut = small && subjectBox(small);
  const at = cut ? { x: cut.x + cut.w / 2, y: cut.y + cut.h / 2 } : autoFocus(src);
  const seen = fitRect(w, h, n.w, n.h, n.fit, n.crop);
  return {
    // its size in pixels, the point to give crop, and the part its layer shows as x, y, w, h
    photo: { w, h },
    subject: { x: part(at.x), y: part(at.y) },
    shown: [seen.sx / w, seen.sy / h, seen.sw / w, seen.sh / h].map(part),
    image: jpeg(canvas),
  };
}

export function closeLook(engine: Engine, pageId: string, id: string) {
  const n = engine.store.get(id)!;
  const src = n.type === "image" && isPhoto(n) ? images.get(n.asset) : undefined;
  const view = n.type === "image" && src ? whole(n, src) : { image: inPlace(engine, pageId, n) };
  if (!view.image) return no("that layer is outside the page");
  return { ok: true as const, layer: id, box: boxOf(n), ...view };
}

// the agent's edit: the layer it named, or the one photo it can only have meant
export async function agentEdit(engine: Engine, open: string, input: unknown) {
  const q = EditPhoto.safeParse(input);
  if (!q.success) return no(q.error.message);
  const { id: named, ...edit } = q.data;
  const layer = layerOf(engine, named);
  const pageId = (layer && engine.store.absolute(layer).page?.id) || open;
  const photos = [...engine.store.all()].filter(
    (n) => n.type === "image" && isPhoto(n) && engine.store.absolute(n.id).page?.id === pageId,
  );
  const id = layer ?? (photos.length === 1 ? photos[0]!.id : undefined);
  if (!photos.length) return no("no photo on the page; place one from find_photos first");
  if (!id || !photos.some((n) => n.id === id))
    return no(`"${named}" is not a photo; the photos are ${photos.map((n) => n.id).join(", ")}`);
  const done = await editImage(engine, id, edit, "ai");
  if (!done.ok) {
    if (edit.edit === "cutout") uncut.add(engine);
    return done;
  }
  const n = engine.store.get(id)!;
  const issues = issuesOf(engine, pageId, measureContext());
  return {
    ok: true as const,
    layer: id,
    box: boxOf(n),
    image: inPlace(engine, pageId, n),
    issues,
  };
}
