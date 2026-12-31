import type { PdfStep } from "@arture/ai-client/pdf";
import type { NodeOf, TextRun } from "@arture/schema";
import { fitText } from "@/editor/text/fit";
import { FONT } from "../every/marks";
import { isNote, noteOp } from "../note/note";
import type { PageNode, PdfSession } from "../session";
import { LOOK } from "../text-size";
import { HIDE, hideOp, lineOp, markOp } from "../tool/shapes";
import { boxesOf, type Spot, wrong } from "./where";

type Step<K extends PdfStep["do"]> = Extract<PdfStep, { do: K }>;
type Text = NodeOf<"text">;
const solid = (color: string) => ({ t: "solid", color });

// things that lie on a page: one op each
function apply(s: PdfSession, label: string, op: object) {
  const r = s.vp?.apply(label, [op]);
  if (r?.errors[0]) wrong(r.errors[0].message);
}

export function mark(s: PdfSession, q: Step<"mark">, spots: readonly Spot[]) {
  const ink = { ...s.inks[q.as], ...(q.color && { color: q.color }) };
  for (const { page, reach, boxes } of spots) {
    if (reach.length) apply(s, "Mark text", markOp(page.id, q.as, reach, ink));
    else if (boxes.length) wrong("only words of the page can be marked; change the layer instead");
  }
}

export function hide(s: PdfSession, spots: readonly Spot[]) {
  for (const spot of spots)
    for (const { x, y, w, h } of boxesOf(spot)) {
      if (w < 1 || h < 1) wrong("a box that hides needs w and h");
      apply(s, "Hide for good", hideOp(spot.page.id, { x, y }, { x: x + w, y: y + h }));
    }
}

const BESIDE = 26;
export function note(s: PdfSession, q: Step<"note">, spots: readonly Spot[]) {
  for (const spot of spots) {
    const [at] = boxesOf(spot);
    if (!at) continue;
    // in the margin beside its words, or right after them
    const beside = at.x > BESIDE ? at.x - BESIDE : at.x + at.w + 4;
    apply(s, "Add a note", noteOp(spot.page, spot.reach.length ? beside : at.x, at.y, q.text));
  }
}

const lookOf = ({ size, color, font, weight, italic }: Step<"text"> | Step<"layer">) => ({
  ...(size && { size }),
  ...(color && { color }),
  ...(font && { font }),
  ...(weight && { weight }),
  ...(italic !== undefined && { italic: italic || undefined }),
});

export function text(s: PdfSession, page: PageNode, q: Step<"text">) {
  const plain = { text: q.text, font: FONT, weight: 400, size: 11, color: "#111111" };
  const runs = [{ ...plain, ...lookOf(q) }] as TextRun[];
  const props = {
    ...LOOK,
    x: q.x,
    y: q.y,
    w: q.w ?? 1,
    h: 1,
    runs,
    ...(q.w && { autoSize: "height" }),
    ...(q.align && { align: q.align }),
  };
  const size = fitText({ ...props, type: "text" } as unknown as Text);
  const op = { op: "create", id: "tmp_new", type: "text", parentId: page.id };
  apply(s, "Add text", { ...op, props: { name: "Text", ...props, ...size } });
}

export function shape(s: PdfSession, page: PageNode, q: Step<"shape">) {
  const { kind, x, y, w, h, color, width, fill } = q;
  if (kind === "line" || kind === "arrow") {
    const [from, to] = [
      { x, y },
      { x: x + w, y: y + h },
    ];
    return apply(s, `Add ${kind}`, lineOp(page.id, kind, from, to, { color, width }));
  }
  const strokes = [{ paint: solid(color), width, align: "inside" }];
  const props = { x, y, w, h, fills: fill ? [solid(fill)] : [], strokes };
  const type = kind === "rectangle" ? "rect" : "ellipse";
  apply(s, `Add ${kind}`, { op: "create", id: "tmp_new", type, parentId: page.id, props });
}

export function layer(s: PdfSession, q: Step<"layer">) {
  const n = s.engine.store.get(q.id);
  if (!n || n.type === "page") return wrong(`there is nothing called "${q.id}" on the pages`);
  if (n.role === HIDE) return wrong("what hides something is moved or removed by the person");
  if (q.remove) return apply(s, "Remove", { op: "delete", id: n.id });
  const { x, y, w, h, color } = q;
  const place = Object.fromEntries(
    Object.entries({ x, y, w, h }).filter(([, v]) => v !== undefined),
  );
  let more: object = {};
  if (n.type === "text") {
    const look = lookOf(q);
    const runs = (q.text === undefined ? n.runs : [{ ...n.runs[0]!, text: q.text }]).map((r) => ({
      ...r,
      ...look,
    })) as TextRun[];
    // a width that is asked for breaks the lines
    const wide = w ? { w, autoSize: "height" as const } : {};
    more = {
      runs,
      ...wide,
      ...fitText({ ...n, ...wide }, runs),
      ...(q.align && { align: q.align }),
    };
  } else if (isNote(n) && q.text) more = { name: q.text };
  else if (color && "fills" in n)
    more = n.fills.length
      ? { fills: [solid(color)] }
      : { strokes: n.strokes.map((line) => ({ ...line, paint: solid(color) })) };
  apply(s, "Change", { op: "update", id: n.id, props: { ...place, ...more } });
}
