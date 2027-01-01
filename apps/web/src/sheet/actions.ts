import {
  type Cell,
  cellName,
  clear,
  decimals,
  fill,
  hide,
  insert,
  isDate,
  type Rect,
  readRef,
  refRect,
  remove,
  restyle,
  type SortKey,
  type StylePatch,
  sort,
  type,
} from "@arture/sheet";
import { toast } from "@arture/ui";
import { refit } from "./fit";
import type { Session } from "./session";

// a whole column of boxes is ticked as far as this
const MOST = 5000;
const across = (b: Rect) => Array.from({ length: b.c1 - b.c0 + 1 }, (_, i) => b.c0 + i);

export function look(s: Session, patch: StylePatch) {
  const { areas } = s.sel;
  s.book.edit(() => {
    restyle(s.book, s.sheet, areas, patch);
    if ("wrap" in patch || "size" in patch)
      for (const b of areas) refit(s, across(s.sheet.trimmed(b) ?? b), b.r0, b.r1);
  });
}
type Flag = "bold" | "italic" | "underline" | "strike" | "wrap";
export function toggle(s: Session, key: Flag) {
  const { at } = s.sel;
  look(s, { [key]: s.sheet.style(at.r, at.c)[key] ? null : true });
}
export function format(s: Session, code: string | null) {
  look(s, { format: code });
}
export function places(s: Session, by: 1 | -1) {
  const { at } = s.sel;
  const v = s.sheet.value(at.r, at.c);
  const code = s.sheet.style(at.r, at.c).format;
  if (isDate(code)) return;
  look(s, { format: decimals(code, by, typeof v === "number" ? v : 0) });
}

export function erase(s: Session) {
  clear(s.book, s.sheet, s.sel.areas);
}

// ticks the boxes that are chosen, or takes them all back when every one is ticked
export function flip(s: Session) {
  const { sheet } = s;
  const boxes = s.sel.areas.flatMap((b) => {
    const cells: Cell[] = [];
    for (const k of sheet.checks)
      if (k.check.kind === "tick")
        for (let r = Math.max(b.r0, k.r0); r <= Math.min(b.r1, k.r1, MOST); r++)
          for (let c = Math.max(b.c0, k.c0); c <= Math.min(b.c1, k.c1); c++) cells.push({ r, c });
    return cells;
  });
  if (!boxes.length) return false;
  const on = boxes.some(({ r, c }) => sheet.value(r, c) !== true);
  type(
    s.book,
    sheet,
    boxes.map((at) => ({ ...at, text: on ? "TRUE" : "FALSE" })),
  );
  return true;
}
// to cells by their names, such as B2, B2:C9 or Costs!A1
export function goTo(s: Session, name: string) {
  const ref = readRef(name);
  const id = ref?.sheet === undefined ? s.sheet.id : s.book.idOf(ref.sheet);
  if (!ref || !id) return false;
  s.open(id);
  const b = refRect(ref);
  s.select([s.whole(b)], { r: b.r0, c: b.c0 });
  s.reveal({ r: b.r0, c: b.c0 });
  return true;
}
// one of the list of the active cell
export function choose(s: Session, text: string) {
  const { r, c } = s.sel.at;
  type(s.book, s.sheet, [{ r, c, text }]);
}
// how things look goes too
export function eraseLooks(s: Session) {
  const keys = ["bold", "italic", "underline", "strike", "color", "fill", "size", "align"] as const;
  const rest = ["valign", "wrap", "format", "top", "right", "bottom", "left"] as const;
  look(s, Object.fromEntries([...keys, ...rest].map((k) => [k, null])));
}

type Side = "rows" | "cols";
const range = (b: Rect, side: Side) =>
  (side === "rows" ? [b.r0, b.r1] : [b.c0, b.c1]) as [number, number];
export function add(s: Session, side: Side, after = false) {
  const [from, to] = range(s.area, side);
  insert(s.book, s.sheet, side, after ? to + 1 : from, to - from + 1);
  s.changed();
}
export function drop(s: Session, side: Side) {
  const [from, to] = range(s.area, side);
  const all = side === "rows" ? s.sheet.rows : s.sheet.cols;
  if (to - from + 1 >= all.count) return;
  remove(s.book, s.sheet, side, from, to - from + 1);
  s.go(s.sel.at);
}
export function hideChosen(s: Session, side: Side, on: boolean) {
  const [from, to] = range(s.area, side);
  hide(s.book, s.sheet, side, from, to - from + 1, on);
}

export function fillOver(s: Session, down: boolean) {
  const b = s.area;
  if (down ? b.r0 === b.r1 : b.c0 === b.c1) return;
  fill(s.book, s.sheet, down ? { ...b, r1: b.r0 } : { ...b, c1: b.c0 }, b, true);
}

// a sum under or beside the numbers that stand there
export function sumUp(s: Session) {
  const { sheet, area, sel } = s;
  const number = (r: number, c: number) =>
    r >= 0 && c >= 0 && typeof sheet.value(r, c) === "number";
  if (area.r0 !== area.r1 || area.c0 !== area.c1) {
    const b = sheet.trimmed(area);
    if (!b) return;
    const lone = b.r0 === b.r1;
    const entries = lone
      ? [{ r: b.r0, c: b.c1 + 1, text: `=SUM(${name(b.r0, b.c0)}:${name(b.r0, b.c1)})` }]
      : across(b).flatMap((c) =>
          number(b.r1, c)
            ? [{ r: b.r1 + 1, c, text: `=SUM(${name(b.r0, c)}:${name(b.r1, c)})` }]
            : [],
        );
    return type(s.book, sheet, entries);
  }
  const { r, c } = sel.at;
  let top = r;
  while (number(top - 1, c)) top--;
  let left = c;
  if (top === r) while (number(r, left - 1)) left--;
  const inner =
    top < r
      ? `${name(top, c)}:${name(r - 1, c)}`
      : left < c
        ? `${name(r, left)}:${name(r, c - 1)}`
        : "";
  s.editing.begin("cell", `=SUM(${inner})`);
  if (!inner) s.editing.caret(5, 5);
  s.editing.moved++;
}
const name = (r: number, c: number) => cellName({ r, c });

// by the column of the active cell; a row of names on top stays where it is
export function sortBy(s: Session, down: boolean, c = s.sel.at.c) {
  const { sheet } = s;
  const f = sheet.filter;
  const b = f ? { r0: f.r0, r1: f.r1, c0: f.c0, c1: f.c1 } : sheet.trimmed(s.block(s.area));
  if (!b) return;
  const head = !!f || headed(s, b);
  sortArea(s, { ...b, r0: b.r0 + (head ? 1 : 0) }, [{ c, down }]);
}
export function sortArea(s: Session, b: Rect, keys: SortKey[]) {
  const done = sort(s.book, s.sheet, b, keys);
  if (!done.ok) toast("Could not sort", { description: done.error });
}
export function headed(s: Session, b: Rect): boolean {
  const { sheet } = s;
  if (b.r1 === b.r0) return false;
  if (sheet.tables.some((t) => t.r0 === b.r0)) return true;
  const cols = across(b);
  const words = cols.every((c) => {
    const v = sheet.value(b.r0, c);
    return typeof v === "string" || v === undefined;
  });
  const below = cols.some((c) => typeof sheet.value(b.r0 + 1, c) !== "string");
  const strong =
    cols.some((c) => sheet.style(b.r0, c).bold) && !cols.some((c) => sheet.style(b.r0 + 1, c).bold);
  return words && (below || strong);
}

// a ready file of the library, as sheets of this one
export async function addReady(s: Session, id: string) {
  const { beginHere } = await import("./starts");
  const first = beginHere(s.book, id);
  if (first) s.open(first);
  s.focus();
  return !!first;
}
