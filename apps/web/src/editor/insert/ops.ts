import { type Entry, type SetInfo, SHAPES } from "@arture/assets";
import { svgUrl } from "./library";

export const INK = "#1f1d1a";
type Box = { x: number; y: number; w: number; h: number };
type Mono = readonly ["f" | "s", string, number, number];

// one create op for a library item, sized into box
export function insertOps(e: Entry, box: Box, pageId: string, set?: SetInfo, mono?: Mono) {
  const base = { id: "tmp_1", parentId: pageId, op: "create" as const };
  const n = e.name.replaceAll("-", " ");
  const props = { name: n[0]?.toUpperCase() + n.slice(1), ...box };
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
    return [{ ...base, type: "image", props: { ...props, asset: svgUrl(e), fit: "fit" } }];
  if (!mono || !set) return [];
  const [mode, d, width, evenodd] = mono;
  const paint = { t: "solid", color: INK };
  return [
    {
      ...base,
      type: "path",
      props: {
        ...props,
        d,
        viewBox: [set.vb, set.vb],
        fillRule: evenodd ? "evenodd" : "nonzero",
        fills: mode === "f" ? [paint] : [],
        strokes: mode === "s" ? [{ paint, width }] : [],
      },
    },
  ];
}
