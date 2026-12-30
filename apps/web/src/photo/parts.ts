import type { Renderer, View } from "@arture/photo/render";
import type { Session } from "./session";

const SIDE = 1024;
const MOST_REACH = 1024;
// parts start on whole steps of this, so that wide blurs come out the same in all of them
const STEP = 64;

export type Part<T> = {
  // where it lies, in px of what is made
  x: number;
  y: number;
  px: T;
  // px along one side of `px`, and how many of them at each side belong to its neighbours
  side: number;
  room: number;
  // how much is done after this one
  done: number;
};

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

// the picture part by part at any size, as a graphics card cannot take a large one at once
export async function* parts<T>(
  s: Session,
  scale: number,
  read: (r: Renderer, v: View) => T,
  off?: AbortSignal,
): AsyncGenerator<Part<T>> {
  const { renderer, photo } = s;
  if (!renderer || photo.empty) throw new Error("There is no picture yet.");
  await s.fonts();
  const [w, h] = [photo.size.w * scale, photo.size.h * scale].map((v) =>
    Math.max(1, Math.round(v)),
  );
  const room = Math.ceil(Math.min(MOST_REACH, renderer.reach * scale + 1) / STEP) * STEP;
  const side = SIDE + room * 2;
  const count = Math.ceil(w! / SIDE) * Math.ceil(h! / SIDE);
  let done = 0;
  try {
    for (let y = 0; y < h!; y += SIDE)
      for (let x = 0; x < w!; x += SIDE) {
        const view = {
          x: (x - room) / scale,
          y: (y - room) / scale,
          zoom: scale,
          w: side,
          h: side,
        };
        let px = read(renderer, view);
        while (!renderer.complete) {
          await next(s);
          off?.throwIfAborted();
          px = read(renderer, view);
        }
        yield { x, y, px, side, room, done: ++done / count };
        await new Promise((go) => setTimeout(go));
        off?.throwIfAborted();
      }
  } finally {
    renderer.rest();
  }
}
export const PART = SIDE;
