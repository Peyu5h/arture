import type { Session } from "../session";

export const FORMATS = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
export type Format = keyof typeof FORMATS;

const TILE = 1024;
const MOST_REACH = 1024;
// parts start on whole steps of this, so that wide blurs come out the same in all of them
const STEP = 64;

// the next time the picture is drawn, or a moment later when nothing asks for it
const next = (s: Session) =>
  new Promise<void>((go) => {
    const off = s.onDraw(done);
    const timer = setTimeout(done, 500);
    function done() {
      clearTimeout(timer);
      off();
      go();
    }
  });

// the whole picture at any size, part by part: a graphics card cannot take a large one at once
export async function render(
  s: Session,
  scale: number,
  on: (part: number) => void = () => undefined,
  off?: AbortSignal,
): Promise<HTMLCanvasElement> {
  const { renderer, photo } = s;
  if (!renderer || photo.empty) throw new Error("There is no picture yet.");
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(photo.size.w * scale));
  canvas.height = Math.max(1, Math.round(photo.size.h * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot make a picture that large.");
  const room = Math.ceil(Math.min(MOST_REACH, renderer.reach * scale + 1) / STEP) * STEP;
  const side = TILE + room * 2;
  const spots: [number, number][] = [];
  for (let y = 0; y < canvas.height; y += TILE)
    for (let x = 0; x < canvas.width; x += TILE) spots.push([x, y]);
  try {
    for (const [i, [x, y]] of spots.entries()) {
      const part = { x: (x - room) / scale, y: (y - room) / scale, zoom: scale, w: side, h: side };
      let px = renderer.read(part);
      while (!renderer.complete) {
        await next(s);
        off?.throwIfAborted();
        px = renderer.read(part);
      }
      ctx.putImageData(new ImageData(px, side, side), x - room, y - room, room, room, TILE, TILE);
      on((i + 1) / spots.length);
      await new Promise((go) => setTimeout(go));
      off?.throwIfAborted();
    }
  } finally {
    renderer.rest();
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
