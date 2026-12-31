import { isFitted, ROW, resize, type Sheet, said } from "@arture/sheet";
import type { Session } from "./session";
import { fontOf, SIZE, widthOf, wrapped } from "./view/text";
import { LINE } from "./view/words";

const family = () => getComputedStyle(document.body).fontFamily;
const MOST = 3000;

// every chosen column or row when the one that was asked for is among them
function chosen(s: Session, i: number, across: boolean): number[] {
  const { rows, cols } = s.sheet;
  const b = s.sel.areas.find((a) =>
    across
      ? a.r0 === 0 && a.r1 >= rows.count - 1 && i >= a.c0 && i <= a.c1
      : a.c0 === 0 && a.c1 >= cols.count - 1 && i >= a.r0 && i <= a.r1,
  );
  const some = b && s.sheet.trimmed(b);
  if (!some) return [i];
  const [from, to] = across ? [some.c0, some.c1] : [some.r0, some.r1];
  return Array.from({ length: Math.min(MOST, to - from + 1) }, (_, k) => from + k);
}

// how wide the widest thing in each of these columns is; nothing for an empty one
function widths(sheet: Sheet, cols: readonly number[]) {
  const font = family();
  const widest = new Map(cols.map((i) => [i, 0]));
  sheet.cells.each((row, col) => {
    const i = sheet.cols.index(col);
    if (!widest.has(i)) return;
    const r = sheet.rows.index(row);
    if (r < 0 || sheet.mergeAt(r, i)) return;
    const style = sheet.style(r, i);
    const head = sheet.tables.some((t) => t.r0 === r && i >= t.c0 && i <= t.c1);
    const { text } = said(sheet.value(r, i), style.format);
    const list = sheet.checkAt(r, i)?.kind === "list" ? 26 : 0;
    const button = sheet.filter?.r0 === r ? 20 : list;
    // no letter is wider than this, so most need not be measured
    if (text.length * (style.size ?? SIZE) * 1.2 + button <= widest.get(i)!) return;
    const w = widthOf(text, fontOf(head ? { ...style, bold: true } : style, font)) + button;
    if (w > widest.get(i)!) widest.set(i, w);
  });
  return cols.map((i) => {
    const w = widest.get(i);
    return [i, w ? Math.min(600, Math.max(32, Math.ceil(w) + 15)) : null] as const;
  });
}
export function fitCols(s: Session, c: number) {
  const all = chosen(s, c, true);
  s.book.edit(() => {
    resize(s.book, s.sheet, "cols", widths(s.sheet, all));
    refit(s, all);
  });
}
// room for what was just written, in columns nobody sized by hand. `as` joins the edit it is for
export function widen(s: Session, sheet: Sheet, cols: readonly number[], as: string) {
  const free = cols.filter((c) => isFitted(sheet, "cols", c));
  const wider = widths(sheet, free).filter(([c, w]) => w && w > sheet.colTrack.sizeOf(c));
  if (wider.length) s.book.edit(() => resize(s.book, sheet, "cols", wider, true), as);
}

function tall(sheet: Sheet, r: number, font: string): number {
  let most = 0;
  for (let c = 0; c < sheet.used.cols; c++) {
    const v = sheet.value(r, c);
    const style = sheet.style(r, c);
    if (v === undefined || v === null || sheet.mergeAt(r, c)) continue;
    const { text } = said(v, style.format);
    const lines =
      typeof v === "string" && (style.wrap || text.includes("\n"))
        ? wrapped(text, fontOf(style, font), sheet.colTrack.sizeOf(c) - 12).length
        : 1;
    most = Math.max(most, lines * (style.size ?? SIZE) * LINE + 6);
  }
  return Math.ceil(most);
}

export function fitRows(s: Session, r: number) {
  tallest(s, chosen(s, r, false));
}
function tallest(s: Session, rows: Iterable<number>) {
  const { sheet } = s;
  const font = family();
  const now = [...rows].flatMap((r) => {
    const h = tall(sheet, r, font);
    const next = h > ROW ? h : null;
    return (next ?? ROW) === sheet.rowTrack.sizeOf(r) ? [] : [[r, next] as const];
  });
  if (now.length) resize(s.book, sheet, "rows", now, true);
}

// rows that nobody sized by hand grow and shrink with wrapped and larger words
export function refit(s: Session, cols: number[], from = 0, to = Number.POSITIVE_INFINITY) {
  const { sheet } = s;
  const rows = new Set<number>();
  const some = new Set(cols);
  const last = Math.min(to, sheet.used.rows - 1);
  sheet.looks.each((row, col, v) => {
    if (!v.wrap && !v.size) return;
    const c = col ? sheet.cols.index(col) : -1;
    if (col && !some.has(c)) return;
    if (row) rows.add(sheet.rows.index(row));
    else for (let r = from; r <= last && rows.size < MOST; r++) rows.add(r);
  });
  tallest(
    s,
    [...rows]
      .filter((r) => r >= from && r <= last && rowSeen(sheet, r) && isFitted(sheet, "rows", r))
      .slice(0, MOST),
  );
}
const rowSeen = (sheet: Sheet, r: number) => sheet.rowTrack.sizeOf(r) > 0;
