import { Fragment, type Node } from "@tiptap/pm/model";
import { edits, join } from "./words";

// a cut names a stretch of the old text; an addition names the place where new content goes
export type Change =
  | { kind: "cut"; from: number; to: number; block: boolean }
  | { kind: "add"; at: number; content: Fragment; block: boolean };

type Token = { size: number; text: string; node: Node };
const WORD = /[\p{L}\p{M}\p{N}'’]+|\s+|./gsu;

function tokens(line: Fragment): Token[] {
  const out: Token[] = [];
  for (const node of line.content) {
    let at = 0;
    if (!node.isText) out.push({ size: node.nodeSize, text: "\uFFFC", node });
    for (const [text] of (node.text ?? "").matchAll(WORD)) {
      out.push({ size: text.length, text, node: node.cut(at, at + text.length) });
      at += text.length;
    }
  }
  return out;
}

const size = (ts: Token[]) => ts.reduce((n, t) => n + t.size, 0);
const letters = (ts: Token[]) => ts.filter((t) => t.text.trim());

// words for words inside one line. null when so little is left that both read better whole
function line(old: Fragment, next: Fragment, start: number, whole: boolean): Change[] | null {
  const a = tokens(old);
  const b = tokens(next);
  const found = edits(a, b, (x, y) => x.node.eq(y.node));
  const cut = found.reduce((n, e) => n + letters(a.slice(e.from, e.to)).length, 0);
  if (!whole && cut > letters(a).length * 0.6 && letters(b).length > 3) return null;
  const small = (from: number, to: number) => !letters(a.slice(from, to)).length;
  return join(found, small).flatMap((e) => {
    const from = start + size(a.slice(0, e.from));
    const to = from + size(a.slice(e.from, e.to));
    const content = Fragment.from(b.slice(e.start, e.end).map((t) => t.node));
    const made: Change[] = [];
    if (to > from) made.push({ kind: "cut", from, to, block: false });
    if (content.size) made.push({ kind: "add", at: to, content, block: false });
    return made;
  });
}

const alike = (a: Node, b: Node) =>
  a.type === b.type && !a.isAtom && JSON.stringify(a.attrs) === JSON.stringify(b.attrs);
const grid = (t: Node) =>
  t.children.map((r) => r.children.map((c) => c.type.name).join()).join(";");

// cell by cell, which only works while both have the same grid
function table(a: Node, b: Node, pos: number): Change[] | null {
  if (grid(a) !== grid(b)) return null;
  const out: Change[] = [];
  a.forEach((row, r, i) => {
    row.forEach((cell, c, j) => {
      out.push(...blocks(cell.content, b.child(i).child(j).content, pos + r + c + 3));
    });
  });
  return out;
}

function pair(a: Node, b: Node, pos: number): Change[] | null {
  if (!alike(a, b)) return null;
  if (a.isTextblock) return line(a.content, b.content, pos + 1, false);
  if (a.type.name === "table") return table(a, b, pos);
  const inner = blocks(a.content, b.content, pos + 1);
  // nothing of it stayed: two whole blocks are easier to read than a mixture
  const stays =
    inner.every((c) => !c.block) || a.children.some((n) => b.children.some((m) => m.eq(n)));
  return stays ? inner : null;
}

export function blocks(old: Fragment, next: Fragment, start: number): Change[] {
  const a = [...old.content];
  const b = [...next.content];
  const places = [start];
  for (const n of a) places.push(places.at(-1)! + n.nodeSize);
  return edits(a, b, (x, y) => x.eq(y)).flatMap((e) => {
    const out: Change[] = [];
    let j = e.start;
    for (let i = e.from; i < e.to; i++) {
      const pos = places[i]!;
      // the next new block that says much the same in the same form
      let match = -1;
      let inner: Change[] | null = null;
      for (let k = j; k < e.end && match < 0; k++) {
        inner = pair(a[i]!, b[k]!, pos);
        if (inner) match = k;
      }
      if (match < 0) {
        if (a[i]!.content.size || a[i]!.isAtom)
          out.push({ kind: "cut", from: pos, to: places[i + 1]!, block: true });
        continue;
      }
      if (match > j) out.push(added(pos, b.slice(j, match)));
      out.push(...inner!);
      j = match + 1;
    }
    if (j < e.end) out.push(added(places[e.to]!, b.slice(j, e.end)));
    return out;
  });
}

const added = (at: number, nodes: Node[]): Change => ({
  kind: "add",
  at,
  content: Fragment.from(nodes),
  block: true,
});

// what changes between a stretch of the page and what would take its place
export const changes = (old: Fragment, next: Fragment, from: number): Change[] =>
  (old.firstChild ?? next.firstChild)?.isInline
    ? line(old, next, from, true)!
    : blocks(old, next, from);
