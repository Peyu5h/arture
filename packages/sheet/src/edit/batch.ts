import { z } from "zod";
import type { Rect } from "../a1";
import type { Book } from "../book";
import { isFormula, type Sheet } from "../sheet";
import { filterBy, merge, setFilter, setTable, sort, unmerge, unsortable } from "./area";
import { freeze, hide, insert, remove, resize } from "./axis";
import { type Plan, planOf } from "./batch-plan";
import { Batch } from "./batch-spec";
import { clear, type Entry, type } from "./cells";
import { restyle } from "./looks";
import { annotate } from "./notes";
import { addRule, clearRules, setCheck } from "./rules";
import { addChart, rename } from "./sheets";
import { summarize } from "./summary";

export type BatchDone =
  // the sheet it was done on, where on it something was written, and what could not be done
  | { ok: true; written: number; sheet: string; areas: Rect[]; problem?: string }
  | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });

// many changes as one step back, all of them or none
export function applyBatch(book: Book, input: unknown, as?: string): BatchDone {
  const q = Batch.safeParse(input);
  if (!q.success) return fail(z.prettifyError(q.error));
  const { sheet: name, make } = q.data;
  const found = name === undefined ? book.sheets[0]?.id : book.idOf(name);
  if (make ? !name || found : !found)
    return fail(make ? "a new sheet needs a name of its own" : `there is no sheet named ${name}`);
  const { plan, bad } = planOf(q.data);
  if (bad.length) return fail(bad.join("; "));
  const entries = plan.writes.flatMap((w) => w.entries);
  const there = found && book.sheet(found);
  const wrong = plan.sort && notSorted(there || undefined, plan.sort, entries);
  if (wrong) return fail(wrong);

  return book.edit(() => {
    const sheet = there || book.sheet(book.addSheet(name))!;
    // what a sheet remembers is thrown away when an edit ends, and each part here reads anew
    for (const { side, from, n } of plan.insert) {
      insert(book, sheet, side, from, n);
      sheet.forget();
    }
    for (const { side, from, n } of plan.remove) {
      remove(book, sheet, side, from, n);
      sheet.forget();
    }
    if (plan.clear.length) clear(book, sheet, plan.clear);
    if (entries.length) type(book, sheet, entries);
    for (const { at, style } of plan.styles) restyle(book, sheet, [at], style);
    sheet.forget();
    for (const at of plan.split) unmerge(book, sheet, at);
    for (const at of plan.merge) {
      merge(book, sheet, at);
      sheet.forget();
    }
    if (plan.sort) sort(book, sheet, plan.sort.at, [plan.sort]);
    mark(book, sheet, plan);
    if (q.data.freeze !== undefined) freeze(book, sheet, "rows", q.data.freeze);
    sheet.forget();
    const problem = q.data.rename === undefined ? null : rename(book, sheet, q.data.rename);
    const done = { ok: true as const, written: entries.length, ...(problem && { problem }) };
    const own = { sheet: sheet.id, areas: plan.writes.flatMap((w) => w.at ?? []) };
    if (!plan.summary) return { ...done, ...own };
    const sum = summarize(book, sheet, plan.summary.at, plan.summary.spec);
    if (!sum.ok) return { ...done, ...own, problem: `no summary: ${sum.error}` };
    return { ...done, sheet: sum.sheet, areas: [sum.area] };
  }, as);
}

// everything that lies over the cells
function mark(book: Book, sheet: Sheet, plan: Plan) {
  for (const at of plan.unrule) {
    clearRules(book, sheet, at);
    sheet.forget();
  }
  // a new rule goes in front, so the first one is added last
  for (const { at, rule } of [...plan.rules].reverse()) {
    addRule(book, sheet, at, rule);
    sheet.forget();
  }
  for (const { at, check } of plan.checks) {
    setCheck(book, sheet, at, check);
    sheet.forget();
  }
  for (const { note, ...cell } of plan.notes) annotate(book, sheet, cell, note);
  if (plan.table) setTable(book, sheet, plan.table.at, plan.table.tone);
  const { filter } = plan;
  if (filter !== undefined) setFilter(book, sheet, filter?.at ?? null);
  if (filter?.by !== undefined && filter.test)
    filterBy(book, sheet, filter.by, { test: { how: filter.test, to: filter.to ?? "" } });
  for (const { side, from, n, px } of plan.sizes)
    resize(
      book,
      sheet,
      side,
      Array.from({ length: n }, (_, i) => [from + i, px] as const),
    );
  for (const { side, from, n } of plan.hide) hide(book, sheet, side, from, n, true);
  for (const { side, from, n } of plan.show) hide(book, sheet, side, from, n, false);
  sheet.forget();
  for (const c of plan.charts) addChart(book, sheet, { ...c, ...beside(sheet, c.range) });
}

// rows can only be put in order by what is known already
function notSorted(
  sheet: Sheet | undefined,
  { at, c }: { at: Rect; c: number },
  entries: readonly Entry[],
) {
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
