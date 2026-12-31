import type { PhotoStep } from "@arture/ai-client/photo";
import type { NewLayer } from "@arture/photo";
import { type NodeOf, TextNode } from "@arture/schema";
import { FONTS } from "@arture/templates";
import { fitText } from "@/editor/text/fit";
import { applied, type NodeLayer } from "../node/edit";
import { inkFor } from "../node/make";
import type { Session } from "../session";

type Words = Extract<PhotoStep, { do: "words" }>;
type TextLayer = NodeLayer & { node: NodeOf<"text"> };

// what is said of the letters, in px of the layer
function runOf(q: Words, px: number) {
  const { font, weight, italic, color } = q;
  return {
    ...(font && { font }),
    ...(weight && { weight: Math.min(900, Math.max(100, Math.round(weight))) }),
    ...(italic !== undefined && { italic }),
    ...(color && { color }),
    ...(q.size && { size: Math.max(4, q.size * px) }),
  };
}

// words stand by their middle, since their size is only known once they are set
export function wordsLayer(s: Session, q: Words): NewLayer {
  const { w, h } = s.photo.size;
  const plain = TextNode.parse({
    id: "node",
    parentId: null,
    index: "a0",
    type: "text",
    x: 0,
    y: 0,
    w: q.w ? (q.w * w) / 100 : 1,
    h: 1,
    align: q.align ?? "center",
    autoSize: q.w ? "height" : "width",
    runs: [
      {
        text: q.text ?? "",
        font: FONTS.sans.family,
        weight: FONTS.sans.weight,
        size: Math.min(w, h) / 12,
        color: inkFor(s),
        ...runOf(q, h / 100),
      },
    ],
  });
  const node = { ...plain, ...fitText(plain) } as NodeOf<"text">;
  const at = { x: ((q.x ?? 50) * w) / 100, y: ((q.y ?? 50) * h) / 100 };
  return {
    type: "node",
    name: (q.text ?? "Text").split("\n")[0]!.slice(0, 40),
    node,
    x: at.x - node.w / 2,
    y: at.y - node.h / 2,
    w: node.w,
    h: node.h,
    size: [node.w, node.h],
  };
}

export function rewritten(s: Session, l: TextLayer, q: Words): Partial<NodeLayer> {
  const { w, h } = s.photo.size;
  const k = l.w / l.size[0];
  const own = runOf(q, h / 100 / k);
  const runs =
    q.text === undefined
      ? l.node.runs.map((r) => ({ ...r, ...own }))
      : [{ ...l.node.runs[0]!, ...own, text: q.text }];
  const next = {
    ...l.node,
    runs,
    ...(q.align && { align: q.align }),
    ...(q.w && { w: (q.w * w) / 100 / k, autoSize: "height" as const }),
  };
  const patch = applied(l, { ...next, ...fitText(next) });
  if (q.x !== undefined) patch.x = (q.x * w) / 100 - patch.w! / 2;
  if (q.y !== undefined) patch.y = (q.y * h) / 100 - patch.h! / 2;
  return patch;
}
