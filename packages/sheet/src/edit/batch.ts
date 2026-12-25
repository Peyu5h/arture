import { z } from "zod";
import { readRef, refRect } from "../a1";
import type { Book } from "../book";
import { Style } from "../style";
import { clear, type } from "./cells";
import { restyle } from "./looks";

const At = z.string().max(80).describe("a cell or an area: B2, B2:D9, C:C, 3:3");
const Written = z.union([z.string().max(8000), z.number(), z.boolean(), z.null()]);
export const Batch = z.object({
  label: z.string().max(80).describe("what the change does, 2 to 6 words"),
  sheet: z.string().optional().describe("the name of the sheet; the first one when left out"),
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
  clear: z.array(At).max(100).default([]),
  styles: z
    .array(z.object({ at: At, style: Style }))
    .max(200)
    .default([]),
});
export type BatchInput = z.input<typeof Batch>;
export type BatchDone = { ok: true; written: number } | { ok: false; error: string };

// many writes as one step back, all of them or none
export function applyBatch(book: Book, input: unknown): BatchDone {
  const q = Batch.safeParse(input);
  if (!q.success) return { ok: false, error: z.prettifyError(q.error) };
  const { sheet: name, writes, styles } = q.data;
  const id = name === undefined ? book.sheets[0]?.id : book.idOf(name);
  const sheet = id && book.sheet(id);
  if (!sheet) return { ok: false, error: `there is no sheet named ${name}` };
  const bad: string[] = [];
  const area = (at: string) => {
    const ref = readRef(at);
    if (!ref || ref.sheet !== undefined) bad.push(at);
    return ref ? refRect(ref) : { r0: 0, r1: 0, c0: 0, c1: 0 };
  };
  const gone = q.data.clear.map(area);
  const looks = styles.map((s) => [area(s.at), s.style] as const);
  const entries = writes.flatMap(({ at, rows }) => {
    const { r0, c0 } = area(at);
    return rows.flatMap((row, r) =>
      row.flatMap((v, c) => {
        if (v === null) return [];
        const text = typeof v === "boolean" ? String(v).toUpperCase() : String(v);
        return [{ r: r0 + r, c: c0 + c, text }];
      }),
    );
  });
  if (bad.length) return { ok: false, error: `not a place on a sheet: ${bad.join(", ")}` };
  book.edit(() => {
    if (gone.length) clear(book, sheet, gone);
    if (entries.length) type(book, sheet, entries);
    for (const [b, style] of looks) restyle(book, sheet, [b], style);
  });
  return { ok: true, written: entries.length };
}
