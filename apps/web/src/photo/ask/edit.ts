import type { Area, Light, PhotoStep } from "@arture/ai-client/photo";
import { SHAPES } from "@arture/assets";
import {
  add,
  change,
  crop,
  Develop,
  develop,
  duplicate,
  filled,
  type Layer,
  mirror,
  type NewLayer,
  type Raster,
  remove,
  reorder,
  resize,
  resizeCanvas,
  SLIDERS,
  tidy,
  turn,
} from "@arture/photo";
import type { Gradient } from "@arture/schema";
import { z } from "zod";
import { widened } from "../node/edit";
import { isText, shapeNode } from "../node/make";
import type { Session } from "../session";
import { rasterFor } from "./area";
import type { Fetched } from "./bring";
import { rewritten, wordsLayer } from "./pieces";

type Step<K extends PhotoStep["do"]> = Extract<PhotoStep, { do: K }>;
export class Mistake extends Error {}
export const wrong = (error: string): never => {
  throw new Mistake(error);
};

const fillOf = (f: Step<"fill">["fill"]): string | Gradient =>
  typeof f === "string"
    ? f
    : {
        t: "linear",
        angle: f.angle ?? 180,
        stops: f.colors.map((c, i, all) => ({ o: i / (all.length - 1), c })),
      };

const within = (v: number, k: number) => Math.min(k, Math.max(-k, v));
// what is asked for as settings of a layer, none of them past its end
function settings({ bands, curve, look, ...set }: Light, was: Develop): Develop {
  const out: Record<string, unknown> = { ...set };
  for (const k of SLIDERS) {
    const v = set[k];
    if (v !== undefined) out[k] = within(v, k === "hue" ? 180 : k === "blur" ? 250 : 100);
  }
  for (const k of ["sharpen", "smooth", "blur", "grain", "fade"] as const)
    if (set[k] !== undefined) out[k] = Math.max(0, out[k] as number);
  if (look) out.look = look;
  if (curve) out.curves = { ...was.curves, rgb: curve };
  if (bands) {
    const mix = { ...was.mix };
    for (const { band, ...m } of bands) mix[band] = { ...mix[band], ...m };
    out.mix = mix;
  }
  const q = Develop.safeParse(out);
  return q.success ? q.data : wrong(z.prettifyError(q.error));
}

// the edits of one batch. masks need the graphics card to know the layers, so they are drawn once
// the rest is written
export class Batch {
  readonly masks = new Map<string, Raster | null>();
  private names = new Map<string, string>();
  constructor(
    private s: Session,
    private from: Fetched,
  ) {}

  private get pic() {
    return this.s.photo;
  }
  private find(id: string): Layer {
    const l = this.pic.layer(this.names.get(id) ?? id);
    return l ?? wrong(`there is no layer "${id}"`);
  }
  private made(layer: NewLayer, as?: string, over?: string) {
    const id = add(this.pic, layer, over);
    if (as) this.names.set(as, id);
    this.s.active = id;
    return id;
  }
  private area(only: Area): Raster {
    return rasterFor(this.s, only, this.from.subject) ?? wrong("nothing is selected in it");
  }
  // the box of something, from parts of the picture
  private box({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
    const { size } = this.pic;
    const box = {
      x: Math.round((x * size.w) / 100),
      y: Math.round((y * size.h) / 100),
      w: Math.max(1, Math.round((w * size.w) / 100)),
      h: Math.max(1, Math.round((h * size.h) / 100)),
    };
    return { ...box, size: [box.w, box.h] as [number, number] };
  }

  light(q: Step<"light">) {
    const own = q.id ? this.find(q.id) : null;
    const target = q.only ? this.part(q.only, own) : (own ?? this.whole());
    const was: Develop = q.reset ? {} : (target.develop ?? {});
    const next = { ...was, ...settings(q.set, was) };
    if (q.reset) change(this.pic, target.id, { develop: tidy(next) });
    else develop(this.pic, target.id, next);
  }
  // light for everything: the only layer, or one over all of them that is there for that
  private whole(): Layer {
    const { layers } = this.pic;
    const top = layers.at(-1)!;
    if (layers.length === 1 || (top.type === "adjust" && !this.pic.mask(top.id))) return top;
    return this.find(this.made({ type: "adjust", name: "Light" }));
  }
  private part(only: Area, own: Layer | null): Layer {
    const area = this.area(only);
    const id = this.made({ type: "adjust", name: "Light in a part" }, undefined, own?.id);
    this.masks.set(id, area);
    return this.find(id);
  }

  words(q: Step<"words">) {
    if (!q.id) {
      if (!q.text) return wrong("new words need a text");
      return void this.made(wordsLayer(this.s, q), q.as);
    }
    const l = this.find(q.id);
    if (!isText(l)) return wrong(`layer "${q.id}" has no words`);
    change(this.pic, l.id, rewritten(this.s, l, q));
  }
  shape(q: Step<"shape">) {
    const { name } = q;
    if (name !== "rectangle" && name !== "ellipse" && !SHAPES.some((x) => x.name === name))
      return wrong(`there is no shape "${name}"`);
    const box = this.box(q);
    const node = { ...shapeNode(name, q.color), w: box.w, h: box.h };
    this.made({ type: "node", name: name[0]!.toUpperCase() + name.slice(1), node, ...box }, q.as);
  }
  fill(q: Step<"fill">) {
    const fill = fillOf(q.fill);
    let id = q.id && this.find(q.id).id;
    if (id && this.pic.layer(id)!.type !== "fill") return wrong(`layer "${q.id}" is no fill`);
    if (id) change(this.pic, id, { fill });
    else id = this.made({ type: "fill", name: "Fill", fill }, q.as);
    if (q.only) this.masks.set(id, this.area(q.only));
  }
  photo(q: Step<"photo">) {
    const p = this.from.photos.get(q)!;
    const { size } = this.pic;
    const k = q.w ? (q.w * size.w) / 100 / p.w : Math.min(size.w / p.w, size.h / p.h, 1);
    const [w, h] = [p.w * k, p.h * k];
    const x = q.x === undefined ? (size.w - w) / 2 : (q.x * size.w) / 100;
    const y = q.y === undefined ? (size.h - h) / 2 : (q.y * size.h) / 100;
    const { asset, name } = p;
    this.made({ type: "picture", name, asset, size: [p.w, p.h], x, y, w, h }, q.as);
  }
  layer({ do: _, id, x, y, w, h, opacity, flip, ...rest }: Step<"layer">) {
    const l = this.find(id);
    const moves = [x, y, w, h, rest.rotation, flip].some((v) => v !== undefined);
    if (moves && l.locked && rest.locked !== false)
      return wrong(`layer "${id}" is locked; unlock it to move it`);
    const { size } = this.pic;
    const wide = w === undefined ? undefined : Math.max(1, (w * size.w) / 100);
    const tall = h === undefined ? undefined : Math.max(1, (h * size.h) / 100);
    // words wrap anew; anything else keeps its shape when only one side is said
    const words = wide && !tall && l.type === "node" && widened(l, wide);
    change(this.pic, l.id, {
      ...rest,
      ...(x !== undefined && { x: (x * size.w) / 100 }),
      ...(y !== undefined && { y: (y * size.h) / 100 }),
      ...((wide || tall) && {
        w: wide ?? (l.w * tall!) / l.h,
        h: tall ?? (l.h * wide!) / l.w,
      }),
      ...words,
      ...(opacity !== undefined && { opacity: opacity / 100 }),
    });
    if (flip) change(this.pic, l.id, { flip: flip === "none" ? undefined : flip });
  }
  order({ id, over }: Step<"order">) {
    const l = this.find(id);
    const others = this.pic.layers.filter((o) => o.id !== l.id);
    const under = over === null ? -1 : others.indexOf(this.find(over));
    reorder(this.pic, l.id, under + 1);
  }
  mask({ id, only }: Step<"mask">) {
    this.masks.set(this.find(id).id, only && this.area(only));
  }
  copy({ id, as }: Step<"copy">) {
    const made = duplicate(this.pic, this.find(id).id)!;
    if (as) this.names.set(as, made);
    this.s.active = made;
  }
  remove({ id }: Step<"remove">) {
    remove(this.pic, this.find(id).id);
  }

  crop(q: Step<"crop">) {
    const { size } = this.pic;
    const box = q.ratio ? this.shaped(q.ratio, q) : this.box({ x: 0, y: 0, w: 100, h: 100, ...q });
    // nothing lies past an edge
    const [x, y] = [Math.max(0, box.x), Math.max(0, box.y)];
    const inside = {
      x,
      y,
      w: Math.min(size.w, box.x + box.w) - x,
      h: Math.min(size.h, box.y + box.h) - y,
    };
    if (inside.w < 1 || inside.h < 1) return wrong("nothing of the picture is left in that crop");
    const cut = q.turn ? filled({ box: inside, turn: q.turn }, size) : { box: inside, turn: 0 };
    const { box: b } = cut;
    const whole = [b.x, b.y, b.w, b.h].map(Math.round) as [number, number, number, number];
    crop(this.pic, { x: whole[0], y: whole[1], w: whole[2], h: whole[3] }, cut.turn);
  }
  // the largest of a shape round a point
  private shaped(ratio: string, { x = 50, y = 50 }: { x?: number; y?: number }) {
    const { w, h } = this.pic.size;
    const [a, b] = ratio.split(/[:/x]/).map(Number);
    if (!a || !b) return wrong(`"${ratio}" is no shape`);
    const k = Math.min(w / a, h / b);
    const [bw, bh] = [a * k, b * k];
    const keep = (v: number, room: number) => Math.min(room, Math.max(0, v));
    return {
      x: keep((x * w) / 100 - bw / 2, w - bw),
      y: keep((y * h) / 100 - bh / 2, h - bh),
      w: bw,
      h: bh,
    };
  }
  turn({ by }: Step<"turn">) {
    turn(this.pic, by === -90 ? -1 : 1);
    if (by === 180) turn(this.pic, 1);
  }
  mirror({ axis }: Step<"mirror">) {
    mirror(this.pic, axis);
  }
  size({ w, h, room }: Step<"size">) {
    (room ? resizeCanvas : resize)(this.pic, w, h);
  }

  run(q: PhotoStep) {
    (this[q.do] as (q: PhotoStep) => void)(q);
  }
}
