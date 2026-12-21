import type { Node, TextRun } from "@arture/schema";

// the props a model (or a person) naturally writes, turned into the node's real props:
// box -> x, y, w, h; fill (or color on a shape) -> fills; on text, color (or fill), size
// (or fontSize), font and text -> runs
export function expandProps(node: Node, props: Record<string, unknown>) {
  const { box, fill, color, size, fontSize, font, text, ...out } = props;
  if (Array.isArray(box) && box.length === 4) [out.x, out.y, out.w, out.h] = box;
  else if (box !== undefined) out.box = box;
  if (node.type === "text") {
    const ink = color ?? fill;
    const px = size ?? fontSize;
    const runs = (Array.isArray(out.runs) ? out.runs : node.runs) as TextRun[];
    const max = Math.max(...runs.map((r) => r.size));
    let next = runs.map((r) => ({
      ...r,
      ...(typeof ink === "string" && { color: ink }),
      ...(typeof font === "string" && { font }),
      ...(typeof px === "number" && px > 0 && { size: Math.round((r.size * px) / max) }),
    }));
    if (typeof text === "string" && next[0]) next = [{ ...next[0], text }];
    if ([ink, font, px, text].some((v) => v !== undefined)) out.runs = next;
    return out;
  }
  const paint = fill ?? color;
  if (typeof paint === "string" && "fills" in node) out.fills = [{ t: "solid", color: paint }];
  else Object.assign(out, { fill, color, size, fontSize, font, text });
  for (const k of ["fill", "color", "size", "fontSize", "font", "text"])
    if (out[k] === undefined) delete out[k];
  return out;
}
