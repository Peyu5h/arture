import { DocStore, drawLocal } from "@arture/engine";
import * as Y from "yjs";
import type { LayerOf } from "../model/schema";

// nothing on it has children, so nothing is ever looked up
const NOBODY = new DocStore(new Y.Doc());
const MOST = 4096;

// words and shapes as px, as large as they are seen
export function picture(layer: LayerOf<"node">, scale: number): OffscreenCanvas {
  const [w, h] = layer.size;
  const k = Math.min(scale, MOST / Math.max(w, h));
  const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(h * k)));
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width / w, canvas.height / h);
  drawLocal(ctx, NOBODY, { ...layer.node, x: 0, y: 0, w, h, rotation: 0 });
  return canvas;
}
