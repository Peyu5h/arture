import { z } from "zod";
import { type Rect, readRef, refRect } from "../a1";
import type { Book } from "../book";
import { isFormula, type Sheet } from "../sheet";
import { CHART_TYPES } from "../specs";
import { Style } from "../style";
import { sort, unsortable } from "./area";
import { freeze, insert, remove } from "./axis";
import { clear, type Entry, type } from "./cells";
import { restyle } from "./looks";
import { addChart } from "./sheets";

const At = z.string().max(80).describe("a cell or an area: B2, B2:D9, C:C, 3:3");
const Lines = z.string().max(20).describe("whole rows or columns: 3:5 or B:C");
const Written = z.union([z.string().max(8000), z.number(), z.boolean(), z.null()]);
export const Batch = z.object({
  label: z.string().max(80).describe("what the change does, 2 to 6 words"),
  sheet: z.string().max(31).optional().describe("its name; the open one when left out"),
  make: z.boolean().default(false).describe("true makes a new sheet of that name"),
  // in the order they are done
  insert: z
    .array(Lines)
    .max(50)
    .default([])
    .describe("empty ones put in, which then stand at this place"),
  remove: z.array(Lines).max(50).default([]).describe("as numbered after insert, last ones first"),
  clear: z.array(At).max(100).default([]),
  writes: z
    .array(
      z.object({
        at: At.describe("the top left cell the rows are written from"),
        rows: z
          .array(z.array(Written).max(200))
          .min(1)
          .max(2000)
          .describe("rows of values as typed: 12, 5%, 2026-01-05, =SUM(A1:A9); null leaves a cell"),
      }),
    )
    .max(100)
    .default([]),
  styles: z
    .array(z.object({ at: At, style: Style }))
    .max(200)
    .default([]),
  sort: z
    .object({
      at: At.describe("without the names on top"),
      by: z.string().max(3),
      down: z.boolean(),
    })
    .partial({ down: true })
    .optional()
    .describe("by a column, C"),
  charts: z
    .array(
      z.object({
        type: z.enum(CHART_TYPES),
        at: At.describe("with the names on top and beside"),
        title: z.string().max(120).default(""),
      }),
    )
    .max(10)
    .default([]),
  freeze: z.number().int().min(0).max(20).optional().describe("rows that stay in view"),
});
export type BatchInput = z.input<typeof Batch>;
export type BatchDone =
  // the sheet it was done on, and where on it something was written
  { ok: true; written: number; sheet: string; areas: Rect[] } | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });

// many changes as one step back, all of them or none
export function applyBatch(book: Book, input: unknown, as?: string): BatchDone {
  const q = Batch.safeParse(input);
  if (!q.success) return fail(z.prettifyError(q.error));
  const { sheet: name, make, writes, styles, charts } = q.data;
  const found = name === undefined ? book.sheets[0]?.id : book.idOf(name);
  if (make ? !name || found : !found)
    return fail(make ? "a new sheet needs a name of its own" : `there is no sheet named ${name}`);

  const bad: string[] = [];
  const area = (at: string): Rect => {
    const ref = readRef(at);
    if (!ref || ref.sheet !== undefined) bad.push(at);
    return ref ? refRect(ref) : { r0: 0, r1: 0, c0: 0, c1: 0 };
  };
  const lines = (at: string) => {
    const ref = readRef(at);
    const { a, b = a } = ref ?? {};
    const side = a?.c === undefined ? "rows" : "cols";
    const [from, to] = side === "rows" ? [a?.r, b?.r] : [a?.c, b?.c];
    const whole = a && (a.r === undefined || a.c === undefined);
    if (!whole || from === undefined || to === undefined) bad.push(at);
    return { side, from: from ?? 0, n: (to ?? 0) - (from ?? 0) + 1 } as const;
  };
  const added = q.data.insert.map(lines);
  const removed = q.data.remove.map(lines);
  const gone = q.data.clear.map(area);
  const looks = styles.map((s) => [area(s.at), s.style] as const);
  const drawn = charts.map((c) => ({ ...c, range: area(c.at) }));
  const order = q.data.sort && {
    at: area(q.data.sort.at),
    c: area(`${q.data.sort.by}1`).c0,
    down: q.data.sort.down ?? false,
  };
  const areas: Rect[] = [];
  const entries = writes.flatMap(({ at, rows }) => {
    const { r0, c0 } = area(at);
    const wide = Math.max(...rows.map((row) => row.length));
    if (wide) areas.push({ r0, c0, r1: r0 + rows.length - 1, c1: c0 + wide - 1 });
    return rows.flatMap((row, r) =>
      row.flatMap((v, c) => {
        if (v === null) return [];
        const text = typeof v === "boolean" ? String(v).toUpperCase() : String(v);
        return [{ r: r0 + r, c: c0 + c, text }];
      }),
    );
  });
  if (bad.length) return fail(`not a place on a sheet: ${bad.join(", ")}`);
  const there = found && book.sheet(found);
  const wrong = order && notSorted(there || undefined, order, entries);
  if (wrong) return fail(wrong);

  return book.edit(() => {
    const sheet = there || book.sheet(book.addSheet(name))!;
    // what a sheet remembers is thrown away when an edit ends, and each part here reads anew
    for (const { side, from, n } of added) {
      insert(book, sheet, side, from, n);
      sheet.forget();
    }
    for (const { side, from, n } of removed) {
      remove(book, sheet, side, from, n);
      sheet.forget();
    }
    if (gone.length) clear(book, sheet, gone);
    if (entries.length) type(book, sheet, entries);
    for (const [b, style] of looks) restyle(book, sheet, [b], style);
    sheet.forget();
    if (order) sort(book, sheet, order.at, [order]);
    for (const c of drawn) addChart(book, sheet, { ...c, ...beside(sheet, c.range) });
    if (q.data.freeze !== undefined) freeze(book, sheet, "rows", q.data.freeze);
    return { ok: true, written: entries.length, sheet: sheet.id, areas };
  }, as);
}

type Order = { at: Rect; c: number };
// rows can only be put in order by what is known already
function notSorted(sheet: Sheet | undefined, { at, c }: Order, entries: readonly Entry[]) {
  const written = new Map(entries.flatMap((e) => (e.c === c ? [[e.r, e.text] as const] : [])));
  for (const [r, text] of written)
    if (r >= at.r0 && r <= at.r1 && text.startsWith("="))
      return "sort in a batch of its own, once the formulas it goes by are worked out";
  const b = sheet?.trimmed(at);
  if (!sheet || !b) return undefined;
  for (let r = b.r0; r <= b.r1; r++)
    if (!written.has(r) && isFormula(sheet.content(r, c)) && sheet.value(r, c) === null)
      return "the column to sort by is still being worked out; try again";
  return unsortable(sheet, b);
}

// to the right of everything, level with what it draws
function beside(sheet: Sheet, b: Rect) {
  const right = Math.max(sheet.used.cols, b.c1 + 1);
  return { x: sheet.colTrack.start(right) + 24, y: sheet.rowTrack.start(b.r0) + 24 };
}
