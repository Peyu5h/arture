import { type Engine, inkOf, isBent, LINT, layoutText, topOf } from "@arture/engine";
import { isCutout, type Node, type NodeOf } from "@arture/schema";
import type { Measure } from "./prepare";

type Box = { x: number; y: number; w: number; h: number };
type Words = Box & { n: NodeOf<"text">; size: number; said: string };
export type Finding = { id: string; severity: "error" | "warn"; message: string };

// as shares of the short side of the page, so every format is judged alike
const NEAR = 0.045;
const SMALL_THING = 0.16;
// more places than this and nobody knows where to look first
const PLACES = 6;
const CELLS = 24;
const EMPTY = 0.3;

const gapOf = (a: number, aEnd: number, b: number, bEnd: number) =>
  Math.max(0, Math.max(a, b) - Math.min(aEnd, bEnd));
// how far apart two boxes are, across and down
const apart = (a: Box, b: Box) =>
  [gapOf(a.x, a.x + a.w, b.x, b.x + b.w), gapOf(a.y, a.y + a.h, b.y, b.y + b.h)] as const;
const name = (n: Node) => n.name ?? n.type;
const quote = (w: Words) => `"${w.said.replace(/\s+/g, " ").slice(0, 28)}"`;

// the words of a page by the room their letters take
function wordsOf(engine: Engine, pageId: string, ctx: NonNullable<Measure>): Words[] {
  return engine.store.descendants(pageId).flatMap((id) => {
    const n = engine.store.get(id)!;
    if (n.type !== "text" || !n.visible || n.opacity < LINT.decorative) return [];
    const said = n.runs.map((r) => r.text).join("");
    if (!said.trim()) return [];
    const { x, y } = engine.store.absolute(id);
    const l = layoutText(ctx, n);
    const size = Math.max(...n.runs.map((r) => r.size));
    if (isBent(n) || n.rotation) return [{ n, said, size, x, y, w: n.w, h: n.h }];
    return [{ n, said, size, x: x + l.left, y: y + topOf(n, l), w: l.width, h: l.height }];
  });
}

// rows of one list or columns of one table: one size, on one edge or one line
function listed(a: Words, b: Words, dx: number, dy: number) {
  if (Math.abs(a.size - b.size) > a.size * 0.05) return false;
  const edge = Math.abs(a.x - b.x) < 3 || Math.abs(a.x + a.w - b.x - b.w) < 3;
  const level = Math.abs(a.y - b.y) < 3;
  return (edge && dy < a.size * 2.5) || (level && dx < a.size * 8);
}

// words that stand close enough to be read as one thing
export function groups(words: Words[]) {
  const out: Words[][] = [];
  for (const w of words) {
    const close = out.filter((g) =>
      g.some((o) => {
        const [dx, dy] = apart(w, o);
        const line = Math.min(w.size, o.size);
        return (
          (dx === 0 && dy < line * 1.1) || (dy === 0 && dx < line * 1.6) || listed(w, o, dx, dy)
        );
      }),
    );
    for (const g of close) out.splice(out.indexOf(g), 1);
    out.push([...close.flat(), w]);
  }
  return out;
}

const REACH = /@[\w-]+|\b[\w-]+\.(?:com|net|org|example|shop|co|io|app|dev)\b|\+?\d[\d ()-]{5,}\d/;

// letters that a frame or a mask cuts off, a comma's tail above all
function clipped(engine: Engine, words: Words[], ctx: NonNullable<Measure>): Finding[] {
  return words.flatMap(({ n, ...w }) => {
    if (n.rotation || isBent(n)) return [];
    const { x, y } = engine.store.absolute(n.id);
    const top = y + topOf(n, layoutText(ctx, n));
    const ink = inkOf(ctx, n).map((b) => ({ ...b, x: x + b.x, y: top + b.y }));
    for (let up = n.parentId; up; up = engine.store.get(up)?.parentId ?? null) {
      const f = engine.store.get(up);
      if (f?.type !== "frame" || !f.clip || f.rotation) continue;
      const at = engine.store.absolute(up);
      const cut = Math.max(
        ...ink.flatMap((b) => [
          at.y - b.y,
          b.y + b.h - at.y - f.h,
          at.x - b.x,
          b.x + b.w - at.x - f.w,
        ]),
      );
      if (cut > Math.max(1, w.size * 0.02))
        return [
          {
            id: n.id,
            severity: "error" as const,
            message: `${name(f)} cuts ${Math.ceil(cut)}px off the letters of ${quote({ n, ...w })}; make the frame larger or take the words out of it`,
          },
        ];
    }
    return [];
  });
}

// small things that belong to no word, no edge and no pattern
function adrift(engine: Engine, page: NodeOf<"page">, words: Words[]): Finding[] {
  const short = Math.min(page.w, page.h);
  const things = engine.store.childIds(page.id).flatMap((id) => {
    const n = engine.store.get(id)!;
    if (n.type === "text" || !n.visible || n.opacity < LINT.decorative) return [];
    return [{ n, x: n.x, y: n.y, w: Math.max(1, n.w), h: Math.max(1, n.h) }];
  });
  return things.flatMap((t) => {
    if (Math.max(t.w, t.h) > short * SMALL_THING) return [];
    const near = (o: Box) => Math.max(...apart(t, o)) < short * NEAR;
    const edge = t.x < 1 || t.y < 1 || t.x + t.w > page.w - 1 || t.y + t.h > page.h - 1;
    const same = things.filter(
      (o) =>
        o.n.type === t.n.type &&
        Math.abs(o.w - t.w) < t.w * 0.3 &&
        Math.abs(o.h - t.h) < t.h * 0.3 + 1,
    );
    if (edge || same.length > 2 || words.some(near)) return [];
    if (things.some((o) => o !== t && near(o) && o.w * o.h < page.w * page.h * 0.8)) return [];
    return [
      {
        id: t.n.id,
        severity: "warn" as const,
        message: `${name(t.n)} floats on its own; tie it to a word, an edge or a pattern, or delete it`,
      },
    ];
  });
}

// a photo from side to side with plain colour above and below cuts a page in three
function banded(engine: Engine, page: NodeOf<"page">): Finding[] {
  return engine.store.childIds(page.id).flatMap((id) => {
    const n = engine.store.get(id)!;
    const wide = n.type === "image" && n.visible && !n.rotation && !n.blend && n.w >= page.w * 0.96;
    if (!wide || n.y < page.h * 0.08 || n.y + n.h > page.h * 0.92) return [];
    if (n.type === "image" && isCutout(n)) return [];
    const message = `${name(n)} lies as a band between two bands of colour; run it off the top or the foot, or let it fill the page`;
    return [{ id, severity: "warn" as const, message }];
  });
}

// the largest stretch of plain ground, on a grid
function hollow(engine: Engine, page: NodeOf<"page">, words: Words[]) {
  const boxes: Box[] = [...words];
  for (const id of engine.store.descendants(page.id)) {
    const n = engine.store.get(id)!;
    if (n.type === "text" || n.type === "group" || !n.visible) continue;
    const { x, y } = engine.store.absolute(id);
    // a flat ground is what is empty; a photo is not
    if (n.type !== "image" && n.w * n.h > page.w * page.h * 0.5) continue;
    boxes.push({ x, y, w: Math.max(1, n.w), h: Math.max(1, n.h) });
  }
  const [cw, ch] = [page.w / CELLS, page.h / CELLS];
  const free = Array.from({ length: CELLS }, (_, r) =>
    Array.from({ length: CELLS }, (_, c) =>
      boxes.every((b) => Math.max(...apart(b, { x: c * cw, y: r * ch, w: cw, h: ch })) > 0),
    ),
  );
  let best = { area: 0, x: 0, y: 0, w: 0, h: 0 };
  const tall = Array<number>(CELLS).fill(0);
  free.forEach((row, r) => {
    row.forEach((f, c) => {
      tall[c] = f ? tall[c]! + 1 : 0;
    });
    for (let from = 0; from < CELLS; from++)
      for (let to = from, h = CELLS; to < CELLS && h; to++) {
        h = Math.min(h, tall[to]!);
        const area = (h * (to - from + 1)) / CELLS ** 2;
        if (area > best.area)
          best = { area, x: from * cw, y: (r - h + 1) * ch, w: (to - from + 1) * cw, h: h * ch };
      }
  });
  return best;
}

// what makes a page look tipped out rather than laid out. it judges a new design as a whole, so
// it says nothing about a page somebody else made
export function composition(engine: Engine, pageId: string, ctx: NonNullable<Measure>): Finding[] {
  const page = engine.store.get(pageId);
  if (page?.type !== "page") return [];
  const words = wordsOf(engine, pageId, ctx);
  const out = [
    ...clipped(engine, words, ctx),
    ...adrift(engine, page, words),
    ...banded(engine, page),
  ];
  const add = (id: string, severity: Finding["severity"], message: string) =>
    out.push({ id, severity, message });
  if (words.length < 3) return out;
  const short = Math.min(page.w, page.h);
  const sets = groups(words);

  const reach = sets.filter((g) => g.some((w) => REACH.test(w.said)));
  const lines = reach.map((g) => quote(g.find((w) => REACH.test(w.said))!));
  if (reach.length > 1)
    add(
      reach[1]![0]!.n.id,
      "error",
      `the ways to get in touch stand in ${reach.length} places (${lines.join(", ")}); put them in one block`,
    );
  if (sets.length > PLACES)
    add(
      pageId,
      sets.length > PLACES + 2 ? "error" : "warn",
      `the words stand in ${sets.length} separate places; bring what belongs together close, 3 to 5 groups in all, and set the groups well apart`,
    );
  const sizes = words.map((w) => w.size).sort((a, b) => b - a);
  const alike = words.filter((w) => {
    const same = words.filter((o) => Math.abs(o.size - w.size) < w.size * 0.12);
    return same.length > 4 && w.size < sizes[0]! * 0.9;
  });
  // a small line under its date or its venue is led by it
  const spread = sets.filter((g) => g.every((w) => alike.includes(w))).length;
  if (spread > 4)
    add(
      pageId,
      "warn",
      `${alike.length} lines of about the same size stand in ${spread} places, so none leads; make date and place clearly larger or join the small ones`,
    );
  const title = words.filter((w) => w.size > sizes[0]! * 0.9).sort((a, b) => b.w - a.w)[0]!;
  // on a card or a slide a small name is a choice
  const poster = page.h >= page.w && title.size < short * 0.16;
  if (poster && title.w < page.w * 0.42 && title.h < page.h * 0.25)
    add(
      title.n.id,
      "warn",
      `the title ${quote(title)} takes ${Math.round((title.w / page.w) * 100)}% of the width; it is the largest thing, so let it be: about as wide as the margins allow`,
    );
  const { area, x, y, w, h } = hollow(engine, page, words);
  if (area > EMPTY)
    add(
      pageId,
      "warn",
      `nothing stands between x ${Math.round(x)} and ${Math.round(x + w)}, y ${Math.round(y)} and ${Math.round(y + h)}, ${Math.round(area * 100)}% of the page; let the picture or the title take it`,
    );
  return out;
}
