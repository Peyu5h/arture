import { type Chunk, type Entry, type SetInfo, SHAPES } from "@arture/assets";
import { fileUrl } from "./library";

export const INK = "#1f1d1a";
type Mono = Chunk[string];
export type Box = { x: number; y: number; w: number; h: number };

// drawn to fill a page, not to sit on it
export const behind = (e: Entry) => e.kind !== "shape" && e.use.startsWith("background");

export const nameOf = (e: Entry) =>
  (e.name[0]?.toUpperCase() + e.name.slice(1)).replaceAll("-", " ");

// how wide a thing goes in
function widthOf(e: Entry, page: { w: number; h: number }) {
  if (behind(e)) return Math.max(page.w, page.h * e.ratio);
  const longest = Math.min(page.w, page.h) * Math.min(1, e.ratio);
  if (e.kind === "object") return longest * 0.42;
  if (e.set !== "arture") return longest * (e.kind === "icon" ? 0.18 : 0.3);
  if (e.use.startsWith("border")) return page.w;
  if (e.use === "frame") return 0.92 * Math.min(page.w, page.h * e.ratio);
  return longest * (e.use.startsWith("spot") ? 0.35 : 0.5);
}

// backgrounds cover the page, frames sit in its middle, garlands run along the top, corners
// start in one, and the rest lands on a point: where it was dropped, or what is in view
export function boxFor(
  e: Entry,
  page: { w: number; h: number },
  at: { x: number; y: number },
  dropped = false,
): Box {
  const wide = widthOf(e, page);
  const [w, h] = [Math.round(wide), Math.round(wide / e.ratio)];
  if (!dropped && e.set === "arture" && /^(border|corner)/.test(e.use)) return { x: 0, y: 0, w, h };
  const middle = behind(e) || (!dropped && e.set === "arture" && e.use === "frame");
  const c = middle ? { x: page.w / 2, y: page.h / 2 } : at;
  return { x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2), w, h };
}

// one create op for a library item, sized into box
export function insertOps(e: Entry, box: Box, pageId: string, set?: SetInfo, mono?: Mono) {
  const base = {
    id: "tmp_1",
    parentId: pageId,
    op: "create" as const,
    ...(behind(e) && { at: "first" as const }),
  };
  const props = { name: nameOf(e), ...box };
  if (e.kind === "shape") {
    const s = SHAPES.find((x) => x.name === e.name)!;
    return [
      {
        ...base,
        type: "path",
        props: {
          ...props,
          d: s.d,
          viewBox: [100, 100],
          fillRule: s.evenodd ? "evenodd" : "nonzero",
          fills: s.stroke ? [] : [{ t: "solid", color: INK }],
          strokes: s.stroke ? [{ paint: { t: "solid", color: INK }, width: 4 }] : [],
        },
      },
    ];
  }
  if (e.style === "color")
    return [{ ...base, type: "image", props: { ...props, asset: fileUrl(e), fit: "fit" } }];
  if (!mono || !set) return [];
  const [mode, d, width, evenodd, w = set.vb, h = set.vb] = mono;
  const paint = { t: "solid", color: INK };
  return [
    {
      ...base,
      type: "path",
      props: {
        ...props,
        d,
        viewBox: [w, h],
        fillRule: evenodd ? "evenodd" : "nonzero",
        fills: mode === "f" ? [paint] : [],
        strokes: mode === "s" ? [{ paint, width }] : [],
        // ink at full strength would drown the words over it
        ...(behind(e) && { opacity: 0.12 }),
      },
    },
  ];
}
