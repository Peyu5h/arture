import type { AlignOp, DistributeOp, Node } from "@arture/schema";
import type { DocStore } from "./doc-store";
import { type Box, type Ctx, local, overlap } from "./ground";
import { boxOf, isBent } from "./render/bend";
import { capHeight, layoutText, topOf } from "./render/text";

type Patches = Map<string, Record<string, unknown>>;
type Result = { ok: true; patches: Patches } | { ok: false; error: string };
const SIZE = { x: "w", y: "h" } as const;

function around(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.w));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: right - x, h: bottom - y };
}

// what a layer shows inside its own box. text is its letters, from the top of the capitals to the
// last baseline, so lines of one size keep sharing baselines whatever letters they have
function shown(n: Node, ctx?: Ctx): Box {
  const box = { x: 0, y: 0, w: n.w, h: n.h };
  if (n.type !== "text" || !ctx) return box;
  const layout = layoutText(ctx, n);
  const down = topOf(n, layout);
  const rows = layout.lines.flatMap(({ pieces, baseline }) => {
    const said = pieces.filter((p) => p.text.trim());
    const [first, last] = [said[0], said.at(-1)];
    if (!first || !last) return [];
    if (isBent(n))
      return said.map((p) => {
        const b = boxOf(p, capHeight(ctx, p.run), 0);
        return { ...b, y: down + b.y };
      });
    const h = Math.max(...said.map((p) => capHeight(ctx, p.run)));
    // letter spacing also follows the last letter, where nobody sees it
    const w = last.x + last.w - (last.run.spacing ?? 0) - first.x;
    return [{ x: first.x, y: down + baseline - h, w, h }];
  });
  return rows.length ? around(rows) : box;
}

const parentOf = (store: DocStore, n: Node) => (n.parentId ? store.get(n.parentId) : undefined);

// a box inside a layer as it lies on the page, through every turned parent
function onPage(store: DocStore, n: Node, b: Box): Box {
  let points = [b.x, b.x + b.w].flatMap((x) => [b.y, b.y + b.h].map((y) => ({ x, y })));
  for (let at: Node | undefined = n; at && at.type !== "page"; at = parentOf(store, at)) {
    const { x, y, w, h, rotation } = at;
    points = points.map((p) => {
      const q = local({ x: 0, y: 0, w, h }, -rotation, p.x, p.y);
      return { x: q.x + x, y: q.y + y };
    });
  }
  return around(points.map((p) => ({ ...p, w: 0, h: 0 })));
}

// where a layer lies on the page, whatever holds it
export const pageBox = (store: DocStore, n: Node) =>
  onPage(store, n, { x: 0, y: 0, w: n.w, h: n.h });

// a move on the page, as a change of the layer's own x and y
function moved(store: DocStore, n: Node, dx: number, dy: number) {
  let turn = 0;
  for (let at = parentOf(store, n); at; at = parentOf(store, at)) turn += at.rotation;
  const d = local({ x: 0, y: 0, w: 0, h: 0 }, turn, dx, dy);
  const far = (v: number) => Math.abs(v) > 0.01;
  return {
    ...(far(d.x) && { x: Math.round(n.x + d.x) }),
    ...(far(d.y) && { y: Math.round(n.y + d.y) }),
  };
}

// words in a box wider than they are reach a side only when the paragraph is set to it. lines that
// wrap already fill their box, and a stack of lines can be centred without changing its edge
function set(n: Node, side: AlignOp["x"], ctx?: Ctx): Node {
  if (n.type !== "text" || !ctx || !side || n.rotation || n.align === side) return n;
  const { lines, width } = layoutText(ctx, n);
  const breaks = n.runs.reduce((k, r) => k + r.text.split("\n").length - 1, 1);
  if (n.w - width < 2 || lines.length > breaks || (side === "center" && breaks > 1)) return n;
  return { ...n, align: side };
}

function pick(store: DocStore, ids: readonly string[]) {
  const nodes: Node[] = [];
  for (const id of new Set(ids)) {
    const n = store.get(id);
    if (!n) return { ok: false as const, error: `node ${id} does not exist` };
    if (n.locked) return { ok: false as const, error: `node ${id} is locked` };
    if (n.type === "page") return { ok: false as const, error: "give layers, not the page" };
    // a frame takes what is in it along
    if (!ids.some((other) => store.isAncestor(other, id))) nodes.push(n);
  }
  return { ok: true as const, nodes };
}

const PART = { left: 0, top: 0, center: 0.5, middle: 0.5, right: 1, bottom: 1 };
type Side = keyof typeof PART;
type Axis = keyof typeof SIZE;

const slide = (axis: Axis, side: Side, boxes: Box[], area: Box) =>
  boxes.map((b) => {
    const free = area[SIZE[axis]] - b[SIZE[axis]];
    return { ...b, [axis]: area[axis] + free * PART[side] };
  });
function slideTogether(axis: Axis, side: Side, boxes: Box[], area: Box) {
  const whole = around(boxes);
  const by = slide(axis, side, [whole], area)[0]![axis] - whole[axis];
  return boxes.map((b) => ({ ...b, [axis]: b[axis] + by }));
}
// layers that were clear of each other and no longer are
const piled = (from: Box[], to: Box[]) =>
  from.some((a, i) =>
    from.some((b, j) => j > i && overlap(a, b) < 1 && overlap(to[i]!, to[j]!) > 1),
  );

export function alignPatches(
  store: DocStore,
  { ids, to, x, y, margin = 0 }: Omit<AlignOp, "op">,
  ctx?: Ctx,
): Result {
  const found = pick(store, ids);
  if (!found.ok) return found;
  if (!x && !y) return { ok: false, error: "align needs x, y or both" };
  const goal = to ?? (found.nodes.length > 1 ? "selection" : "page");
  // the layer the others go to stays where it is
  const nodes = found.nodes.filter((n) => n.id !== goal);
  if (!nodes.length) return { ok: false, error: "nothing to align" };
  const boxes = (all: Node[]) => all.map((n) => onPage(store, n, shown(n, ctx)));
  const from = boxes(nodes);
  const meet = goal === "selection";
  let area = around(from);
  if (!meet) {
    const at = goal === "page" ? store.absolute(nodes[0]!.id).page : store.get(goal);
    if (!at) return { ok: false, error: `node ${goal} does not exist` };
    const b = at.type === "page" ? { x: 0, y: 0, w: at.w, h: at.h } : boxes([at])[0]!;
    area = { x: b.x + margin, y: b.y + margin, w: b.w - margin * 2, h: b.h - margin * 2 };
  }

  let sets = nodes.map((n) => set(n, x, ctx));
  let start = boxes(sets);
  let end = start;
  // on the way to a page or a layer, layers never land on each other: they go as one block
  if (x) {
    end = slide("x", x, start, area);
    if (!meet && piled(from, end)) {
      [sets, start] = [nodes, from];
      end = slideTogether("x", x, from, area);
    }
  }
  if (y) {
    const next = slide("y", y, end, area);
    end = !meet && piled(end, next) ? slideTogether("y", y, end, area) : next;
  }
  const patches: Patches = new Map();
  nodes.forEach((n, i) => {
    const s = sets[i]!;
    patches.set(n.id, {
      ...moved(store, n, end[i]!.x - start[i]!.x, end[i]!.y - start[i]!.y),
      ...(s !== n && s.type === "text" && { align: s.align }),
    });
  });
  return { ok: true, patches };
}

// the same space between neighbours: the one asked for, or an equal share between the outer two
export function distributePatches(
  store: DocStore,
  { ids, axis, gap }: Omit<DistributeOp, "op">,
  ctx?: Ctx,
): Result {
  const found = pick(store, ids);
  if (!found.ok) return found;
  if (found.nodes.length < (gap === undefined ? 3 : 2))
    return { ok: false, error: "distribute needs three layers, or two and a gap" };
  const size = SIZE[axis];
  const list = found.nodes
    .map((n) => ({ n, box: onPage(store, n, shown(n, ctx)) }))
    .sort((a, b) => a.box[axis] - b.box[axis]);
  const [first, last] = [list[0]!.box, list.at(-1)!.box];
  const used = list.reduce((sum, { box }) => sum + box[size], 0);
  const space = gap ?? (last[axis] + last[size] - first[axis] - used) / (list.length - 1);
  let at = first[axis];
  const patches: Patches = new Map();
  for (const { n, box } of list) {
    const by = at - box[axis];
    patches.set(n.id, axis === "x" ? moved(store, n, by, 0) : moved(store, n, 0, by));
    at += box[size] + space;
  }
  return { ok: true, patches };
}
