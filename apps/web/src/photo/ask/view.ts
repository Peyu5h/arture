import type { Trial } from "@arture/photo/render";
import { only } from "../paint/stamp";
import { trial, whenReady, whole } from "../reading";
import { type Session, undeveloped } from "../session";

const SIDE = 1024;
const PATIENCE = 8000;

// once pictures and letters that came with an edit are there
const settled = (s: Session) =>
  Promise.race([
    new Promise<void>((go) => void whenReady(s, go)),
    new Promise<void>((go) => void setTimeout(go, PATIENCE)),
  ]);

// the picture as a small jpeg. grey shows where it is see-through
export async function view(s: Session, q: { id?: string | undefined; before?: boolean } = {}) {
  await settled(s);
  const as: Trial | null = q.id ? only(s, [q.id]) : q.before ? undeveloped(s.photo) : null;
  const read = () => whole(s, SIDE);
  const px = as ? trial(s, as, read) : read();
  if (!px) return undefined;
  const from = new OffscreenCanvas(px.width, px.height);
  from.getContext("2d")!.putImageData(px, 0, 0);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [px.width, px.height];
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, px.width, px.height);
  ctx.drawImage(from, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.82);
}
