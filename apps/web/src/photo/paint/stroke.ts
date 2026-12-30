import { add, type Layer, paint, type Spot, setMask } from "@arture/photo";
import { type How, heal, type Mode, Painter, type Tip } from "@arture/photo/render";
import { toast } from "@arture/ui";
import { drag } from "@/video/timeline/drag";
import type { Session, Side } from "../session";
import type { Locate } from "../stage/move";

type On = {
  layer: Layer;
  side: Side;
  // the document was changed to make room for the paint, which is one step with it
  made: boolean;
};

// what a brush works on: the chosen layer or its mask. what has no px of its own gets a mask, or
// a paint layer over it
export function surface(s: Session, mode: "paint" | "erase" | "retouch"): On | null {
  const { layer: l, photo } = s;
  const say = (title: string, description: string) => {
    toast(title, { description });
    return null;
  };
  if (!l) return say("Nothing to paint on", "Choose a layer first.");
  if (!l.visible) return say("This layer is hidden", "Show it, or choose another one.");
  const own = l.type === "picture" || l.type === "paint";
  if (s.side === "mask" && photo.mask(l.id)) {
    if (mode !== "retouch") return { layer: l, side: "mask", made: false };
    return say("This works on pictures", "Press the picture of the layer, beside its mask.");
  }
  if (own) return { layer: l, side: "pixels", made: false };
  if (mode === "retouch") return say("This works on pictures", "Choose a picture or paint layer.");
  if (l.type === "node" && mode === "paint") {
    const id = add(photo, { type: "paint", name: "Paint" }, l.id);
    s.pick(id);
    return { layer: photo.layer(id)!, side: "pixels", made: true };
  }
  const made = !photo.mask(l.id);
  if (made) setMask(photo, l.id, { base: 1, pieces: new Map() });
  s.pick(l.id, "mask");
  return { layer: l, side: "mask", made };
}

// "#rrggbb" as the graphics card has it
export const colorOf = (hex: string, a = 1) => [
  ...[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255),
  a,
];
// a mask knows only light and dark
export function tintOf(s: Session, side: Side, hex = s.colors[0], a = 1) {
  const c = colorOf(hex, a);
  if (side === "pixels") return c;
  const y = c[0]! * 0.2126 + c[1]! * 0.7152 + c[2]! * 0.0722;
  return [y, y, y, a];
}

// writes what a painter did into the document
export function keep(s: Session, painter: Painter, on: On) {
  const names = new Map(
    [...painter.finish()].map(([at, px]) => [at, px && s.pieces.put(px)] as const),
  );
  painter.named(names);
  paint(s.photo, on.layer.id, on.side, names, on.made);
}
export function leave(s: Session, painter: Painter, on: On) {
  painter.cancel();
  if (on.made) s.undo();
  s.redraw();
}

const MODES: Partial<Record<Session["tool"], Mode>> = {
  brush: "paint",
  eraser: "erase",
  clone: "clone",
  heal: "paint",
};
// shown over what is going to be healed
const VEIL = [1, 1, 1, 0.55];

const pressure = (e: PointerEvent) =>
  e.pointerType === "pen" ? Math.max(0.05, e.pressure || 0.5) : 1;

export function stroke(s: Session, e: PointerEvent, at: Locate) {
  const { tool, renderer } = s;
  const mode = MODES[tool] ?? s.retouch;
  const start = at(e);
  if (tool === "clone" && !s.source) {
    toast("Choose what to copy first", {
      description: "Hold Alt and press a spot, or use Set the source above.",
    });
    return;
  }
  const kind = mode === "paint" || mode === "erase" ? mode : "retouch";
  const on = surface(s, tool === "heal" ? "retouch" : kind);
  if (!on || !renderer) return;
  const painter = new Painter(renderer, on.layer, on.side, s.chosen);
  const { size, hardness, opacity } = s.brush;
  const tip = (p: Spot, ev: PointerEvent): Tip => ({ ...p, r: (size / 2) * pressure(ev) });
  if (tool === "clone") s.shift ??= { x: s.source!.x - start.x, y: s.source!.y - start.y };
  const how: How = {
    ...{ mode, amount: tool === "heal" ? 1 : opacity / 100 },
    color: tool === "heal" ? VEIL : tintOf(s, on.side),
    ...(s.shift && tool === "clone" && { from: s.shift }),
  };
  const lay = (a: Tip, b: Tip) => {
    if (mode === "smudge") return painter.smudge(a, b, hardness / 100, (opacity / 100) * 0.9);
    const part = painter.line(a, b, hardness / 100);
    if (part) painter.paint(part, how);
  };
  // the way goes through the middles between the spots that are heard of, so it has no corners
  let last = tip(start, e);
  let middle = last;
  const go = (to: Tip) => {
    const next = { x: (last.x + to.x) / 2, y: (last.y + to.y) / 2, r: (last.r + to.r) / 2 };
    const far = Math.hypot(next.x - middle.x, next.y - middle.y);
    const steps = Math.max(1, Math.min(64, Math.ceil(far / Math.max(1.5, last.r / 4))));
    let from = middle;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const on = (k: "x" | "y" | "r") =>
        (1 - t) ** 2 * middle[k] + 2 * t * (1 - t) * last[k] + t * t * next[k];
      const spot = { x: on("x"), y: on("y"), r: on("r") };
      lay(from, spot);
      from = spot;
    }
    [middle, last] = [next, to];
  };
  // from the end of the last one in a straight line
  if (e.shiftKey && s.ended) lay({ ...s.ended, r: last.r }, last);
  else lay(last, last);
  s.redraw();

  const end = (ok: boolean) => {
    if (!ok) return leave(s, painter, on);
    lay(middle, last);
    s.ended = last;
    if (tool === "heal" && !mend(painter)) {
      toast("There is nothing near it to take from", { description: "Try a smaller spot." });
      return leave(s, painter, on);
    }
    keep(s, painter, on);
  };
  return drag(e, {
    move(ev) {
      for (const c of ev.getCoalescedEvents?.() ?? []) go(tip(at(c), c));
      go(tip(at(ev), ev));
      s.redraw();
    },
    end,
    click: () => end(true),
  });
}

const MOST = 700;
function mend(painter: Painter): boolean {
  const spot = painter.around(0);
  const part = spot && painter.around(Math.min(MOST, Math.ceil(Math.max(spot.w, spot.h) * 2.4)));
  if (!part) return false;
  const px = painter.read(part);
  const done = heal(px);
  painter.write(part, px.data);
  return done;
}
