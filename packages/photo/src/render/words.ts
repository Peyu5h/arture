import { DocStore, drawLocal } from "@arture/engine";
import * as Y from "yjs";
import type { LayerOf } from "../model/schema";

// nothing on it has children, so nothing is ever looked up
const NOBODY = new DocStore(new Y.Doc());
const MOST = 4096;

// how far a shadow, a line or the tail of a letter goes past the box
function room({ node }: LayerOf<"node">): number {
  const line = Math.max(0, ...(node.strokes ?? []).map((s) => s.width));
  const letters = node.type === "text" ? Math.max(...node.runs.map((r) => r.size)) * 0.5 : 0;
  const far = (node.effects ?? []).map((e) =>
    e.t === "blur"
      ? e.r * 3
      : Math.max(Math.abs(e.x), Math.abs(e.y)) + e.blur * 2 + (e.spread ?? 0),
  );
  return Math.ceil(line + Math.max(letters, ...far, 0));
}

// words and shapes as px, as large as they are seen, with room round them
export function picture(layer: LayerOf<"node">, scale: number) {
  const more = room(layer);
  const [w, h] = layer.size;
  const [fw, fh] = [w + more * 2, h + more * 2];
  const k = Math.min(scale, MOST / Math.max(fw, fh));
  const image = new OffscreenCanvas(Math.max(1, Math.ceil(fw * k)), Math.max(1, Math.ceil(fh * k)));
  const ctx = image.getContext("2d")!;
  ctx.scale(image.width / fw, image.height / fh);
  ctx.translate(more, more);
  drawLocal(ctx, NOBODY, { ...layer.node, x: 0, y: 0, w, h, rotation: 0 });
  return { image, room: more };
}
