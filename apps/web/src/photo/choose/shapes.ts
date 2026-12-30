import { blank, combine, type How, laid, type Raster, type Spot } from "@arture/photo";
import { drag } from "@/video/timeline/drag";
import type { Session } from "../session";
import type { Locate } from "../stage/move";

// a selection is kept no finer than this, which is plenty for an edge
const MOST = 4096;
export function rasterSize({ w, h }: { w: number; h: number }) {
  const k = Math.min(1, MOST / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)), k };
}

// a shape in px of the picture as a raster of it; `wide` draws its line instead of filling it
export function rasterOf(s: Session, path: Path2D, box: DOMRect, wide = 0): Raster {
  const { w, h, k } = rasterSize(s.photo.size);
  const more = wide / 2 + 2;
  const x = Math.max(0, Math.floor((box.x - more) * k));
  const y = Math.max(0, Math.floor((box.y - more) * k));
  const r = Math.min(w, Math.ceil((box.right + more) * k));
  const b = Math.min(h, Math.ceil((box.bottom + more) * k));
  if (r <= x || b <= y) return blank(w, h);
  const canvas = new OffscreenCanvas(r - x, b - y);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.setTransform(k, 0, 0, k, -x, -y);
  if (wide) {
    Object.assign(ctx, { lineWidth: wide, lineCap: "round", lineJoin: "round" });
    ctx.stroke(path);
  } else ctx.fill(path, "evenodd");
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const part = new Uint8Array(data.length / 4);
  for (let i = 0; i < part.length; i++) part[i] = data[i * 4 + 3]!;
  const at = { x, y, w: r - x, h: b - y };
  return laid({ w: at.w, h: at.h, data: part }, at, w, h);
}

// shift adds and alt takes away, whatever is set
export const howOf = (s: Session, e: { shiftKey: boolean; altKey: boolean }): How =>
  e.shiftKey && e.altKey ? "intersect" : e.shiftKey ? "add" : e.altKey ? "subtract" : s.how;
export function join(s: Session, raster: Raster, how: How) {
  s.choose(combine(s.chosen, raster, how));
}

const boxOf = (spots: readonly Spot[]) => {
  const [xs, ys] = [spots.map((p) => p.x), spots.map((p) => p.y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return new DOMRect(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
};
export type Sketch = {
  spots: Spot[];
  shape: "box" | "round" | "line";
  closed: boolean;
  wide: number;
};
export function pathOf({ spots, shape, closed }: Sketch): Path2D {
  const path = new Path2D();
  const b = boxOf(spots);
  if (shape === "box") path.rect(b.x, b.y, b.width, b.height);
  else if (shape === "round")
    path.ellipse(
      b.x + b.width / 2,
      b.y + b.height / 2,
      b.width / 2,
      b.height / 2,
      0,
      0,
      Math.PI * 2,
    );
  else {
    for (const { x, y } of spots) path.lineTo(x, y);
    if (spots.length === 1) path.lineTo(spots[0]!.x + 0.01, spots[0]!.y);
    if (closed) path.closePath();
  }
  return path;
}

const done = (s: Session, sketch: Sketch, how: How) => {
  s.draw(null);
  join(s, rasterOf(s, pathOf(sketch), boxOf(sketch.spots), sketch.wide), how);
};

// a box or an ellipse, pulled from one corner to the other
export function frame(s: Session, e: PointerEvent, at: Locate) {
  const how = howOf(s, e);
  const a = at(e);
  const shape = s.frame;
  let sketch: Sketch | null = null;
  return drag(e, {
    move(ev) {
      let b = at(ev);
      // shift that was pressed later keeps it even; before, it says to add
      if (ev.shiftKey && !e.shiftKey) {
        const far = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        b = { x: a.x + Math.sign(b.x - a.x) * far, y: a.y + Math.sign(b.y - a.y) * far };
      }
      const whole = (p: Spot) => ({ x: Math.round(p.x), y: Math.round(p.y) });
      const spots = shape === "box" ? [whole(a), whole(b)] : [a, b];
      sketch = { spots, shape, closed: true, wide: 0 };
      s.draw(sketch);
    },
    end: (ok) => (ok && sketch ? done(s, sketch, how) : s.draw(null)),
    click: () => how === "new" && s.choose(null),
  });
}

export function lasso(s: Session, e: PointerEvent, at: Locate) {
  const how = howOf(s, e);
  const sketch: Sketch = { spots: [at(e)], shape: "line", closed: true, wide: 0 };
  return drag(e, {
    move(ev) {
      for (const c of ev.getCoalescedEvents?.() ?? [ev]) sketch.spots.push(at(c));
      s.draw(sketch);
    },
    end: (ok) => (ok ? done(s, sketch, how) : s.draw(null)),
    click: () => how === "new" && s.choose(null),
  });
}

// a brush that chooses instead of painting; it adds unless it is told to take away
export function sweep(s: Session, e: PointerEvent, at: Locate) {
  const how = howOf(s, e);
  const sketch: Sketch = { spots: [at(e)], shape: "line", closed: false, wide: s.brush.size };
  s.draw(sketch);
  const end = (ok: boolean) =>
    ok ? done(s, sketch, how === "subtract" ? how : "add") : s.draw(null);
  return drag(e, {
    move(ev) {
      for (const c of ev.getCoalescedEvents?.() ?? [ev]) sketch.spots.push(at(c));
      s.draw(sketch);
    },
    end,
    click: () => end(true),
  });
}

// corner by corner. a press on the first one, a double press or enter closes it
const NEAR = 10;
export function corner(s: Session, e: PointerEvent, at: Locate) {
  const spot = at(e);
  const now = s.sketch;
  if (!now) {
    s.draw({ spots: [spot, spot], shape: "line", closed: false, wide: 0 });
    s.sketchHow = howOf(s, e);
    return undefined;
  }
  const first = now.spots[0]!;
  const home = Math.hypot(first.x - spot.x, first.y - spot.y) * s.camera.zoom < NEAR;
  if ((home && now.spots.length > 3) || e.detail > 1) closeCorners(s);
  else s.draw({ ...now, spots: [...now.spots.slice(0, -1), spot, spot] });
  return undefined;
}
export function closeCorners(s: Session) {
  const now = s.sketch;
  if (!now) return;
  const spots = now.spots.slice(0, -1);
  if (spots.length < 3) return s.draw(null);
  done(s, { ...now, spots, closed: true }, s.sketchHow);
}
