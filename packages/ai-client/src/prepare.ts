import { SHAPES } from "@arture/assets";
import { type Engine, hugged, isBent, layoutText, type lint } from "@arture/engine";
import type { Node } from "@arture/schema";
import { z } from "zod";
import { FACES, ONE_WEIGHT } from "./faces";

export type Measure = Parameters<typeof lint>[2];
// turns the short id of a photo the agent was shown into its address
export type PhotoOf = (id: string) => string | undefined;
// one drawing of the library: a path to colour, or a picture in its own colours, one of
// which can be changed when it says from what
export type Drawing =
  | { d: string; box: [number, number]; evenodd?: boolean; stroke?: number | undefined }
  | { asset: string; from?: string | undefined };
// what the place running the tools can offer: a canvas to measure on, the photos and drawings
// shown so far, and the layers the agent made itself
export type Host = {
  measure?: Measure | undefined;
  photo?: PhotoOf | undefined;
  drawing?: ((name: string) => Drawing | undefined) | undefined;
  mine?: ReadonlySet<string> | undefined;
};
type Props = Record<string, unknown>;

const Loose = z.looseObject({
  op: z.string(),
  id: z.string(),
  type: z.string().optional(),
  props: z.record(z.string(), z.unknown()).optional(),
});
const FAMILIES = new Map(FACES.map((f) => [f.family.toLowerCase(), f.family]));
const known = (font: string) => FAMILIES.get(font.trim().toLowerCase());

// what only the tools know, settled before the engine sees the op: photo ids, mask names and
// font names. fit is taken off here and done after the text exists
export function prepare(raw: unknown, photo?: PhotoOf) {
  const op = Loose.safeParse(raw);
  if (!op.success || !op.data.props) return { op: raw, fit: false };
  const { fit, ...rest } = op.data.props;
  const props: Props = typeof fit === "string" ? { ...rest, fit } : rest;
  // an image's picture goes by many names
  const alias = ["image", "photo", "src"].find((k) => typeof props[k] === "string");
  if (alias && (op.data.type ?? "image") === "image") {
    props.asset ??= props[alias];
    delete props[alias];
  }
  const { asset, mask, font } = props;
  if (typeof asset === "string" && !/^(https?:|local:|data:|\/showcase\/)/.test(asset)) {
    const url = photo?.(asset.replace(/^(photo|asset):/, ""));
    if (!url) return { error: `no photo "${asset}"; use an id from find_photos` };
    props.asset = url;
    props.fit ??= "crop";
  }
  if (typeof mask === "string" && !/^\s*[Mm][\s\d.-]/.test(mask)) {
    const shape = SHAPES.find((s) => s.name === mask.toLowerCase() && !s.stroke);
    if (!shape) return { error: `no shape "${mask}" to mask with; use find_elements` };
    props.mask = shape.d;
  }
  // some models escape a line break twice
  if (typeof props.text === "string") props.text = props.text.replaceAll("\\n", "\n");
  // a family nobody can draw would silently fall back to another one
  if (typeof font === "string" && FAMILIES.size) props.font = known(font) ?? font;
  const text = typeof op.data.text === "string" && op.data.text.replaceAll("\\n", "\n");
  return { op: { ...op.data, ...(text && { text }), props }, fit: fit === true };
}

const isText = (n?: Node): n is Extract<Node, { type: "text" }> => n?.type === "text";

// bold on a face that has none
export function plainWeight(engine: Engine, id: string) {
  const n = engine.store.get(id);
  if (!isText(n) || !n.runs.some((r) => ONE_WEIGHT.has(r.font) && r.weight !== 400)) return;
  const runs = n.runs.map((r) => (ONE_WEIGHT.has(r.font) ? { ...r, weight: 400 } : r));
  engine.transact(() => engine.patchNode(id, { runs }), "ai");
}

// the largest size at which the words fill their box without wrapping
export function fitText(engine: Engine, id: string, ctx: NonNullable<Measure>) {
  let n = engine.store.get(id);
  // bent words in a square run round the circle in it, over its top or under its bottom, so two
  // layers with one box make a ring
  const round = isText(n) && isBent(n) && Math.abs(n.w - n.h) < 1;
  if (round && isText(n)) {
    const props = { align: "center", valign: n.curve! > 0 ? "top" : "bottom" };
    engine.transact(() => engine.patchNode(id, props), "ai");
    n = engine.store.get(id);
  }
  for (let i = 0; i < 3 && isText(n); i++) {
    const free = layoutText(ctx, { ...n, autoSize: "width" });
    const wide = (round && free.across) || Math.max(...free.lines.map((l) => l.width));
    const k = Math.min(n.w / wide, n.h / free.height);
    if (!Number.isFinite(k) || Math.abs(k - 1) < 0.004) return;
    const runs = n.runs.map((r) => ({
      ...r,
      size: Math.max(1, Math.floor(r.size * k * 10) / 10),
      ...(r.spacing && { spacing: r.spacing * k }),
    }));
    engine.transact(() => engine.patchNode(id, { runs }), "ai");
    n = engine.store.get(id);
  }
}

export const bent = (engine: Engine, id: string) => {
  const n = engine.store.get(id);
  return isText(n) && isBent(n);
};

// nobody can guess the room bent words take, so the box of each of these follows its letters
export function hug(engine: Engine, ids: Iterable<string>, ctx: NonNullable<Measure>) {
  for (const id of ids) {
    const n = engine.store.get(id);
    if (isText(n)) engine.transact(() => engine.patchNode(id, hugged(ctx, n)), "ai");
  }
}

// how big each text really came out, so the next move is measured rather than guessed
export function measured(engine: Engine, ids: Iterable<string>, ctx?: Measure) {
  if (!ctx) return undefined;
  const out: Record<string, { size: number; w: number; h: number; lines: number }> = {};
  for (const id of new Set(ids)) {
    const n = engine.store.get(id);
    if (!isText(n)) continue;
    const l = layoutText(ctx, n);
    out[id] = {
      size: Math.max(...n.runs.map((r) => r.size)),
      w: Math.round(l.width),
      h: Math.round(l.height),
      lines: l.lines.length,
    };
  }
  return Object.keys(out).length ? out : undefined;
}
