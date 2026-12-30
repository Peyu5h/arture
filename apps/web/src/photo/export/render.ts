import type { Renderer, View } from "@arture/photo/render";
import { PART, parts } from "../parts";
import type { Session } from "../session";

export const FORMATS = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
export type Format = keyof typeof FORMATS;

// the whole picture at any size
export async function render(
  s: Session,
  scale: number,
  on: (part: number) => void = () => undefined,
  off?: AbortSignal,
  read = (r: Renderer, v: View) => r.read(v),
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(s.photo.size.w * scale));
  canvas.height = Math.max(1, Math.round(s.photo.size.h * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot make a picture that large.");
  for await (const { x, y, px, side, room, done } of parts(s, scale, read, off)) {
    ctx.putImageData(new ImageData(px, side, side), x - room, y - room, room, room, PART, PART);
    on(done);
  }
  return canvas;
}

export async function encode(canvas: HTMLCanvasElement, format: Format, quality: number) {
  let from = canvas;
  if (format === "jpg") {
    // it has no see-through px, and black is what nobody expects there
    from = document.createElement("canvas");
    [from.width, from.height] = [canvas.width, canvas.height];
    const ctx = from.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, from.width, from.height);
    ctx.drawImage(canvas, 0, 0);
  }
  const blob = await new Promise<Blob | null>((go) =>
    from.toBlob(go, FORMATS[format], quality / 100),
  );
  if (blob?.type !== FORMATS[format]) throw new Error(`This browser cannot write ${format}.`);
  return blob;
}
