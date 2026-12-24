import { isCutout, type Node, type TextRun } from "@arture/schema";
import { trimPath } from "./path-box";

type Props = Record<string, unknown>;
const isObject = (v: unknown): v is Props => typeof v === "object" && v !== null;

// "#hex", or { colors, angle, radial, at } for a gradient with even stops unless at says where
function paint(v: unknown) {
  if (typeof v === "string") return { t: "solid", color: v };
  if (!isObject(v) || !Array.isArray(v.colors)) return v;
  const { colors, angle, radial, at } = v;
  // a list of places that does not match the colours is dropped rather than failing the layer
  const places = Array.isArray(at) && at.length === colors.length ? at : null;
  const stops = colors.map((c, i) => ({
    o: places ? places[i] : i / Math.max(1, colors.length - 1),
    c,
  }));
  return radial ? { t: "radial", stops } : { t: "linear", angle: angle ?? 180, stops };
}

// { color, width, dash } or a list of them
function strokes(v: unknown) {
  return [v].flat().map((s) => {
    if (typeof s === "string") return { paint: paint(s), width: 2 };
    if (!isObject(s) || s.paint) return s;
    const { color, ...rest } = s;
    return { width: 2, ...rest, paint: paint(color) };
  });
}

const clamp = (v: unknown, min: number, max: number) =>
  typeof v === "number" ? Math.min(max, Math.max(min, v)) : v;
const each = (v: unknown, fix: (k: string, v: unknown) => unknown) =>
  isObject(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(k, x)])) : v;

// a crop cannot zoom out past the photo
const crop = (v: unknown) => each(v, (k, x) => (k === "zoom" ? clamp(x, 1, 8) : clamp(x, 0, 1)));
// 1 leaves a photo as it is; a value near 0 is written as a change from that, never as black
const adjust = (v: unknown) =>
  each(v, (k, x) => {
    if (k === "gray") return clamp(x, 0, 1);
    const change = typeof x === "number" && (x < 0 || (k !== "saturate" && x < 0.25));
    return clamp(change ? 1 + x : x, 0, 3);
  });

// a line that runs up or to the left, as a level one turned to the same place
function level(at: { x: number; y: number; w: number; h: number; rotation: number }) {
  const { x, y, w, h, rotation } = at;
  if (w >= 0 && h >= 0) return {};
  const long = Math.hypot(w, h);
  const turn = (Math.atan2(h, w) * 180) / Math.PI;
  return { x: x + w / 2 - long / 2, y: y + h / 2, w: long, h: 0, rotation: rotation + turn };
}

// a new drawing without a view box is as big as it was drawn, whatever size came with it
function drawn({ path, ...rest }: Props): Props {
  const props: Props = { ...rest, ...(isObject(path) ? path : path !== undefined && { d: path }) };
  const box = typeof props.d === "string" && !props.viewBox && trimPath(props.d);
  if (!box) return props;
  const from = (v: unknown) => (typeof v === "number" ? v : 0);
  return { ...props, ...box, x: from(props.x) + box.x, y: from(props.y) + box.y };
}

// null for "none": left out of a new layer, taken off one that is there. what paints a layer
// has its own meaning for it
const PAINTS = new Set(["stroke", "shadow", "blur"]);
function plain(props: Props, fresh: boolean): Props {
  const kept = Object.entries(props).filter(([k, v]) => v !== null || !fresh || PAINTS.has(k));
  return Object.fromEntries(
    kept.map(([k, v]) => [k, v === null && !PAINTS.has(k) ? undefined : v]),
  );
}

// a cut-out has no frame to crop to: a new size is the room it gets, and it keeps its shape there
function whole(now: Node, { crop: c, ...props }: Props): Props {
  // a crop sent along out of habit, which would undo the close one a cut-out comes with
  if (isObject(c) && typeof c.zoom === "number" && c.zoom > 1) return { ...props, crop: c };
  const { w, h, x = now.x, y = now.y } = props;
  const [kw, kh] = [w, h].map((v, i) => (typeof v === "number" ? v / (i ? now.h : now.w) : null));
  if (kw == null && kh == null) return props;
  const k = Math.min(kw ?? kh!, kh ?? kw!);
  const [nw, nh] = [now.w * k, now.h * k];
  const middle = (at: unknown, room: unknown, size: number) =>
    typeof at === "number" && typeof room === "number" ? at + (room - size) / 2 : at;
  return { ...props, w: nw, h: nh, x: middle(x, w, nw), y: middle(y, h, nh) };
}

const FLIPS: Record<string, string | undefined> = {
  horizontal: "x",
  vertical: "y",
  both: "xy",
  true: "x",
  false: undefined,
  none: undefined,
};

// a page's colour or gradient, however it is wrapped
const ground = (v: unknown): unknown => {
  if (!isObject(v) || Array.isArray(v.stops)) return v;
  if (Array.isArray(v.colors)) return v.colors.length > 1 ? paint(v) : v.colors[0];
  return ground(v.fill ?? v.color);
};

// values that have one sensible meaning, brought into the range the document keeps
export function tidy(type: Node["type"], props: Props, now?: Node): Props {
  // id and type are often repeated among the props
  const { box, crop: c, adjust: a, id: _, type: __, ...out } = plain(props, !now);
  if (Array.isArray(box) && box.length === 4) [out.x, out.y, out.w, out.h] = box;
  else if (box !== undefined) out.box = box;
  if (c !== undefined) out.crop = crop(c);
  if (out.blend === "normal") out.blend = undefined;
  if (String(out.flip) in FLIPS) out.flip = FLIPS[String(out.flip)];
  if (out.curve !== undefined) out.curve = clamp(out.curve, -360, 360) || undefined;
  if (a !== undefined) out.adjust = adjust(a);
  for (const k of type === "page" ? ["background", "fill", "bg", "color"] : []) {
    const tint = ground(out[k]);
    if (tint === undefined) continue;
    delete out[k];
    out.background ??= tint;
  }
  if (type === "path") return now ? out : drawn(out);
  if (now?.type === "image" && isCutout(now) && !now.mask && !out.mask && !out.asset)
    return whole(now, out);
  if (type !== "line") return out;
  const num = (k: "x" | "y" | "w" | "h" | "rotation") => {
    const v = out[k] ?? now?.[k];
    return typeof v === "number" ? v : 0;
  };
  const at = { x: num("x"), y: num("y"), w: num("w"), h: num("h"), rotation: num("rotation") };
  return { ...out, ...level(at) };
}

// the props a model (or a person) naturally writes, turned into the node's real props:
// box -> x, y, w, h; stroke -> strokes; shadow and blur -> effects; fill (or color on a shape)
// -> fills; on text, everything about the letters -> runs
export function expandProps(node: Node, props: Props) {
  const { stroke, shadow, blur, ...rest } = tidy(node.type, props, node);
  const out: Props = {};
  if (stroke !== undefined) out.strokes = stroke === null ? [] : strokes(stroke);
  if (shadow !== undefined || blur !== undefined) {
    const kept = (node.effects ?? []).filter(
      (e) => !(e.t === "shadow" && shadow !== undefined) && !(e.t === "blur" && blur !== undefined),
    );
    out.effects = [
      ...kept,
      ...(shadow ? [shadow].flat().map((s) => ({ t: "shadow", ...(s as Props) })) : []),
      ...(blur ? [{ t: "blur", r: blur }] : []),
    ];
  }
  if (node.type === "text") return { ...out, ...letters(node.runs, rest) };
  const { fill, color, ...plain } = rest;
  const p = fill ?? color;
  if (p === undefined) return { ...out, ...plain };
  if ("fills" in node) return { ...out, ...plain, fills: [paint(p)] };
  // named so the caller can say this layer has no fill
  return { ...out, ...plain, [fill === undefined ? "color" : "fill"]: p };
}

function letters(now: readonly TextRun[], props: Props) {
  const { fill, color, size, fontSize, font, text, weight, italic, underline, ...rest } = props;
  const { spacing, letterSpacing, ...out } = rest;
  if (out.valign === "center") out.valign = "middle";
  const px = size ?? fontSize;
  const same = {
    color: color ?? fill,
    font,
    weight,
    italic,
    underline,
    spacing: spacing ?? letterSpacing,
  };
  const set = Object.fromEntries(Object.entries(same).filter(([, v]) => v !== undefined));
  if (px === undefined && text === undefined && !Object.keys(set).length) return out;
  const runs = (Array.isArray(out.runs) ? out.runs : now) as TextRun[];
  const max = Math.max(...runs.map((r) => r.size));
  const next = runs.map((r) => ({
    ...r,
    ...set,
    ...(typeof px === "number" && px > 0 && { size: Math.round((r.size * px) / max) }),
  }));
  out.runs = typeof text === "string" && next[0] ? [{ ...next[0], text }] : next;
  return out;
}
