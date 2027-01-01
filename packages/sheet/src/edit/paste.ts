import { type Cell, inside, type Rect, refName, refRect } from "../a1";
import type { Book } from "../book";
import { partsOf, shifted, toKept } from "../formula";
import type { Note } from "../note";
import { type Content, isFormula, type Sheet } from "../sheet";
import type { StylePatch } from "../style";
import { merge, unmerge } from "./area";
import { colsOf, lay, put, type } from "./cells";
import { hang } from "./notes";

// what was taken from a sheet, as it was then
export type Clip = {
  sheet: string;
  from: Rect;
  cells: (Content | null)[][];
  looks: (StylePatch | null)[][];
  merges: Rect[];
  notes: (Cell & Note)[];
  cut: boolean;
};

export function take(sheet: Sheet, from: Rect, cut = false): Clip {
  const b = sheet.trimmed(from) ?? { ...from, r1: from.r0, c1: from.c0 };
  const each = <T>(read: (r: number, c: number) => T) =>
    Array.from({ length: b.r1 - b.r0 + 1 }, (_, r) =>
      Array.from({ length: b.c1 - b.c0 + 1 }, (_, c) => read(b.r0 + r, b.c0 + c)),
    );
  return {
    sheet: sheet.id,
    from: b,
    cells: each((r, c) => sheet.content(r, c) ?? null),
    looks: each((r, c) => sheet.looks.get(sheet.rows.id(r), sheet.cols.id(c)) ?? null),
    merges: sheet.merges.filter((m) => inside(b, m.r0, m.c0)),
    notes: sheet.notes.filter((n) => inside(b, n.r, n.c)),
    cut,
  };
}

export type PasteWhat = "all" | "values" | "looks";
// lays a clip down at a corner, again and again when the chosen area is a whole number of times
// larger; gives back the area it covers
export function paste(
  book: Book,
  sheet: Sheet,
  at: Rect,
  clip: Clip,
  what: PasteWhat = "all",
): Rect {
  const h = clip.cells.length;
  const w = clip.cells[0]?.length ?? 0;
  const [tall, wide] = [at.r1 - at.r0 + 1, at.c1 - at.c0 + 1];
  const times = !clip.cut && tall % h === 0 && wide % w === 0;
  const to: Rect = {
    ...at,
    r1: at.r0 + (times ? tall : h) - 1,
    c1: at.c0 + (times ? wide : w) - 1,
  };
  const source = book.sheet(clip.sheet);
  // values as they are now; the sheet may be gone
  const values =
    what === "values" && source
      ? clip.cells.map((row, r) =>
          row.map((_, c) => source.value(clip.from.r0 + r, clip.from.c0 + c)),
        )
      : null;
  book.edit(() => {
    if (clip.cut && source) {
      put(source, clip.from, () => null);
      const rows = source.rows.spans(clip.from.r0, h);
      source.looks.fill(rows, colsOf(source, clip.from), () => null);
      if (clip.merges.length) unmerge(book, source, clip.from);
      for (const n of clip.notes) hang(source, n, null);
    }
    if (what !== "looks")
      put(sheet, to, (r, c) => {
        const v = clip.cells[r % h]![c % w];
        if (values) {
          const now = values[r % h]![c % w];
          return now === undefined || now === null || typeof now === "object" ? null : now;
        }
        if (!isFormula(v)) return v;
        // cut cells keep reading what they read
        if (clip.cut)
          return clip.sheet === sheet.id ? v : { f: named(book, v.f, clip.sheet, sheet.id) };
        const by = [
          to.r0 + r - (r % h) - clip.from.r0,
          to.c0 + c - (c % w) - clip.from.c0,
        ] as const;
        return { f: shifted(v.f, clip.sheet, by, book, sheet.id) };
      });
    if (what !== "values") {
      sheet.looks.fill(
        sheet.rows.spans(to.r0, to.r1 - to.r0 + 1),
        colsOf(sheet, to),
        (r, c) => clip.looks[r % h]![c % w]!,
      );
      if (sheet.merges.length) unmerge(book, sheet, to);
      for (const n of sheet.notes) if (inside(to, n.r, n.c)) hang(sheet, n, null);
      for (let r = to.r0; r <= to.r1; r += h)
        for (let c = to.c0; c <= to.c1; c += w) {
          const [dr, dc] = [r - clip.from.r0, c - clip.from.c0];
          for (const m of clip.merges)
            merge(book, sheet, { r0: m.r0 + dr, r1: m.r1 + dr, c0: m.c0 + dc, c1: m.c1 + dc });
          for (const { r: y, c: x, ...note } of clip.notes)
            hang(sheet, { r: y + dr, c: x + dc }, note);
        }
    }
    if (clip.cut && source) follow(book, source, clip.from, sheet, to);
  });
  return to;
}

function named(book: Book, f: string, from: string, to: string): string {
  const text = partsOf(f, from, book).map((p) =>
    typeof p === "string"
      ? p
      : "lost" in p
        ? "#REF!"
        : refName({ ...p.ref, sheet: book.nameOf(p.sheet) ?? "" }),
  );
  return toKept(text.join(""), to, book);
}

// formulas that read cut cells read them where they went
function follow(book: Book, source: Sheet, from: Rect, target: Sheet, to: Rect) {
  const [dr, dc] = [to.r0 - from.r0, to.c0 - from.c0];
  for (const s of book.sheets)
    s.cells.each((row, col, v) => {
      if (!isFormula(v)) return;
      let changed = false;
      const text = partsOf(v.f, s.id, book).map((p) => {
        if (typeof p === "string") return p;
        if ("lost" in p) return "#REF!";
        const b = refRect(p.ref);
        if (p.sheet !== source.id || !inside(from, b.r0, b.c0) || !inside(from, b.r1, b.c1))
          return refName(p.ref);
        changed = true;
        const on = (e: typeof p.ref.a) => ({ ...e, r: e.r! + dr, c: e.c! + dc });
        const { sheet: _, ...ref } = p.ref;
        return refName({
          ...(target.id !== s.id && { sheet: target.name }),
          a: on(ref.a),
          ...(ref.b && { b: on(ref.b) }),
        });
      });
      if (changed) s.cells.set(row, col, { f: toKept(text.join(""), s.id, book) });
    });
}

// words from anywhere else, read as if they had been typed
export function pasteText(book: Book, sheet: Sheet, at: Rect, rows: string[][]): Rect {
  const w = Math.max(...rows.map((r) => r.length));
  // one value fills everything that is chosen
  const one = rows.length === 1 && w === 1;
  const area = one ? (sheet.trimmed(at) ?? at) : at;
  const to = one ? area : { ...at, r1: at.r0 + rows.length - 1, c1: at.c0 + w - 1 };
  const wide = to.c1 - to.c0 + 1;
  const tall = to.r1 - to.r0 + 1;
  const all = one ? Array(tall).fill(Array(wide).fill(rows[0]![0]!)) : rows;
  if (tall * wide >= 2000) lay(book, sheet, to.r0, to.c0, all);
  else {
    const entries = all.flatMap((row: string[], r) =>
      Array.from({ length: wide }, (_, c) => ({ r: to.r0 + r, c: to.c0 + c, text: row[c] ?? "" })),
    );
    type(book, sheet, entries);
  }
  return to;
}
