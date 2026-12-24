import type { Engine } from "@arture/engine";
import { z } from "zod";
import { typing } from "./on";
import type { Viewport } from "./viewport";

export const MIME = "application/x-arture+json";
const SKIP = new Set(["id", "parentId", "index", "type"]);

type Snap = { type: string; props: Record<string, unknown>; children: Snap[] };
const Snap: z.ZodType<Snap> = z.lazy(() =>
  z.object({
    type: z.string(),
    props: z.record(z.string(), z.unknown()),
    children: z.array(Snap),
  }),
);
const Clip = z.object({ arture: z.literal(1), from: z.string(), roots: z.array(Snap) });
export type Clip = z.infer<typeof Clip>;

export function snapshot(engine: Engine, id: string): Snap | null {
  const n = engine.store.get(id);
  if (!n) return null;
  const props: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(n)) if (!SKIP.has(k)) props[k] = v;
  const children = engine.store.childIds(id).flatMap((c) => snapshot(engine, c) ?? []);
  return { type: n.type, props, children };
}

// create ops for a tree; returns the tmp id of its root
export function createOps(
  snap: Snap,
  parentId: string,
  ops: unknown[],
  at?: { x: number; y: number },
) {
  const id = `tmp_${ops.length + 1}`;
  ops.push({ op: "create", id, type: snap.type, parentId, props: { ...snap.props, ...at } });
  for (const c of snap.children) createOps(c, id, ops);
  return id;
}

// the selection without children whose ancestor is also selected
export function roots(engine: Engine) {
  const sel = engine.selected;
  return sel.filter((id) => !sel.some((a) => a !== id && engine.store.isAncestor(a, id)));
}

let buffer: Clip | null = null;
let pastes = 0;

export function copy(engine: Engine, pageId: string) {
  const list = roots(engine).flatMap((id) => {
    const s = snapshot(engine, id);
    if (!s) return [];
    // roots keep their page position so they land in the same place on any page
    const a = engine.store.absolute(id);
    return [{ ...s, props: { ...s.props, x: a.x, y: a.y } }];
  });
  return list.length ? hold(pageId, list) : null;
}

export function hold(from: string, roots: Snap[]) {
  buffer = { arture: 1, from, roots };
  pastes = 0;
  return buffer;
}

export function paste(vp: Viewport, engine: Engine, pageId: string, clip = buffer) {
  if (!clip?.roots.length) return;
  if (clip.roots[0]?.type === "page")
    return void import("./slides/ops").then((m) => m.pasteSlides(vp, clip.roots, pageId));
  // pasting where it was copied steps each copy down-right so it does not hide the original
  const step = clip.from === pageId ? 24 * ++pastes : 0;
  const ops: unknown[] = [];
  const tmp = clip.roots.map((s) =>
    createOps(s, pageId, ops, { x: Number(s.props.x) + step, y: Number(s.props.y) + step }),
  );
  const r = vp.apply("Paste", ops);
  engine.select(tmp.map((t) => r.ids[t]).filter((x): x is string => !!x));
}

export const canPaste = () => !!buffer;

function pasteText(vp: Viewport, engine: Engine, pageId: string, text: string) {
  const c = vp.toWorld();
  const r = vp.apply("Paste text", [
    {
      op: "create",
      id: "tmp_t",
      type: "text",
      parentId: pageId,
      text: text.slice(0, 2000),
      textRole: "body",
      props: { x: Math.round(c.x - 240), y: Math.round(c.y - 20), w: 480, h: 40 },
    },
  ]);
  if (r.ids.tmp_t) engine.select([r.ids.tmp_t]);
}

const parse = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

// system copy, cut and paste while the canvas side of the editor has focus
export function bindClipboard(vp: Viewport, engine: Engine, page: () => string) {
  const onCopy = (e: ClipboardEvent, cut: boolean) => {
    if (typing(e.target) || !e.clipboardData) return;
    const clip = copy(engine, page());
    if (!clip) return;
    e.preventDefault();
    e.clipboardData.setData(MIME, JSON.stringify(clip));
    const words = engine.selected.flatMap((id) => {
      const n = engine.store.get(id);
      return n?.type === "text" ? [n.runs.map((r) => r.text).join("")] : [];
    });
    e.clipboardData.setData("text/plain", words.join("\n"));
    if (cut)
      vp.apply(
        "Cut",
        roots(engine).map((id) => ({ op: "delete", id })),
      );
  };
  const onPaste = (e: ClipboardEvent) => {
    if (typing(e.target) || !e.clipboardData) return;
    e.preventDefault();
    const raw = e.clipboardData.getData(MIME);
    const clip = raw ? Clip.safeParse(parse(raw)) : null;
    if (clip?.success) return paste(vp, engine, page(), clip.data);
    const files = [...e.clipboardData.files];
    if (files.length)
      return void import("./upload").then((m) => m.addFiles(vp, engine, page(), files));
    const text = e.clipboardData.getData("text/plain").trim();
    // copy from a menu only fills our buffer, so an empty system clipboard falls back to it
    if (text) pasteText(vp, engine, page(), text);
    else paste(vp, engine, page());
  };
  const c = (e: ClipboardEvent) => onCopy(e, false);
  const x = (e: ClipboardEvent) => onCopy(e, true);
  window.addEventListener("copy", c);
  window.addEventListener("cut", x);
  window.addEventListener("paste", onPaste);
  return () => {
    window.removeEventListener("copy", c);
    window.removeEventListener("cut", x);
    window.removeEventListener("paste", onPaste);
  };
}
