import type { Node, TextRun } from "@arture/schema";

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

// the props a model (or a person) naturally writes, turned into the node's real props:
// box -> x, y, w, h; stroke -> strokes; shadow and blur -> effects; fill (or color on a shape)
// -> fills; on text, everything about the letters -> runs
export function expandProps(node: Node, props: Props) {
  const { box, stroke, shadow, blur, ...rest } = props;
  const out: Props = {};
  if (Array.isArray(box) && box.length === 4) [out.x, out.y, out.w, out.h] = box;
  else if (box !== undefined) out.box = box;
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
