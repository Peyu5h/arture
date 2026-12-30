import {
  type Book,
  type Change,
  fromKept,
  isFormula,
  partsOf,
  type Sheet,
  unkey,
} from "@arture/sheet";
import type { Cells, FromCalc, ToCalc } from "./protocol";

const JUMPS = /\b(INDIRECT|OFFSET)\(/;
const ALL = "*";
// columns a formula may read before the whole sheet is sent instead
const MANY = 60;

// keeps the results of formulas up to date in a worker. only what formulas read is sent there,
// and nothing is loaded before the first formula
export class Calc {
  private worker: Worker | null = null;
  private busy = false;
  // the answer on its way starts from nothing
  private fresh = false;
  private failed = 0;
  private reload = false;
  private dirty = new Map<string, Set<string>>();
  // columns that are there already, and formulas, by sheet
  private sent = new Map<string, Set<string>>();
  private live = new Map<string, Set<string>>();
  private order: string[] = [];
  private has = false;
  private timer = 0;
  private off: () => void;
  settled = false;
  private waiting: (() => void)[] = [];

  constructor(
    private book: Book,
    private onResults: () => void,
  ) {
    this.off = book.onChange((changes) => this.heard(changes));
    this.reload = true;
    this.later();
  }

  close() {
    this.off();
    clearTimeout(this.timer);
    this.worker?.terminate();
  }

  // ahead of the first formula somebody is about to finish
  warm() {
    this.worker ??= this.start();
  }
  private start() {
    const w = new Worker(new URL("./calc.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<FromCalc>) => this.done(e.data);
    w.onerror = () => this.done({ kind: "failed", error: "worker" });
    return w;
  }

  private heard(changes: Change[]) {
    for (const { sheet, part, keys } of changes) {
      if (part === "rows" || part === "cols" || part === "sheet") this.reload = true;
      if (part !== "cells" || this.reload) continue;
      const set = this.dirty.get(sheet) ?? new Set();
      for (const k of keys ?? []) set.add(k);
      this.dirty.set(sheet, set);
    }
    if (this.reload || this.dirty.size) this.later();
  }

  private later() {
    if (!this.busy && !this.timer) this.timer = window.setTimeout(() => this.send());
  }

  private send() {
    this.timer = 0;
    const load = this.reload || !this.has;
    if (load) {
      this.sent.clear();
      this.order = this.book.sheets.map((s) => s.id);
      this.live = new Map(this.order.map((id) => [id, new Set()]));
    }
    const dirty = this.dirty;
    this.dirty = new Map();
    this.reload = false;
    const cells = new Map(this.order.map((id, i) => [id, blank(i)]));
    const wanted = new Map<string, Set<string>>();
    const want = (id: string, col: string) => {
      if (this.sent.get(id)?.has(col) || this.sent.get(id)?.has(ALL)) return;
      wanted.set(id, (wanted.get(id) ?? new Set()).add(col));
    };
    const formula = (s: Sheet, row: string, col: string, f: string) => {
      const [r, c] = [s.rows.index(row), s.cols.index(col)];
      if (r < 0 || c < 0) return;
      this.has = true;
      this.live.get(s.id)!.add(`${row},${col}`);
      cells.get(s.id)!.formulas.push({
        r,
        c,
        text: fromKept(f, s.id, this.book),
        key: `${row},${col}`,
      });
      if (JUMPS.test(f)) for (const id of this.order) want(id, ALL);
      for (const p of partsOf(f, s.id, this.book)) {
        if (typeof p === "string" || "lost" in p) continue;
        const [a, b] = [p.ref.a.c ?? 0, (p.ref.b ?? p.ref.a).c ?? Number.POSITIVE_INFINITY];
        const { cols } = this.book.sheet(p.sheet)!;
        if (b - a > MANY) want(p.sheet, ALL);
        else for (let i = a; i <= b; i++) want(p.sheet, cols.id(i));
      }
    };
    const literal = (s: Sheet, row: string, col: string, v: string | number | boolean | null) => {
      const [r, c] = [s.rows.index(row), s.cols.index(col)];
      if (r < 0 || c < 0) return;
      const out = cells.get(s.id)!;
      out.r.push(r);
      out.c.push(c);
      out.v.push(v);
    };
    // formulas first: they say which other cells are needed
    if (load) {
      for (const s of this.book.sheets)
        s.cells.each((row, col, v) => isFormula(v) && formula(s, row, col, v.f));
    } else
      for (const [id, keys] of dirty) {
        const s = this.book.sheet(id);
        if (!s || !cells.has(id)) continue;
        const known = this.sent.get(id);
        for (const k of keys)
          s.cells.cellsOf(k, (row, col) => {
            const v = s.cells.get(row, col);
            if (isFormula(v)) return formula(s, row, col, v.f);
            const key = `${row},${col}`;
            s.results.delete(key);
            if (this.live.get(id)!.delete(key) || known?.has(col) || known?.has(ALL))
              literal(s, row, col, v ?? null);
          });
      }
    if (!this.has) return this.settle();
    for (const [id, cols] of wanted) {
      const s = this.book.sheet(id)!;
      const all = cols.has(ALL);
      const known = this.sent.get(id);
      s.cells.each((row, col, v) => {
        if ((all || cols.has(col)) && !known?.has(col) && !isFormula(v)) literal(s, row, col, v);
      });
      this.sent.set(id, new Set([...(known ?? []), ...cols]));
    }
    const some = [...cells.values()].filter((c) => c.r.length || c.formulas.length);
    if (!some.length && !load) return this.settle();
    this.warm();
    this.busy = true;
    this.fresh = load;
    const names = this.order.map((id) => this.book.nameOf(id)!);
    const message: ToCalc = load
      ? { kind: "load", names, cells: some }
      : { kind: "set", cells: some };
    this.worker!.postMessage(message);
  }

  // once nothing is left to work out; a calculation that hangs holds nobody up for long
  idle(): Promise<void> {
    if (!this.busy && !this.timer) return Promise.resolve();
    return new Promise((done) => {
      this.waiting.push(done);
      setTimeout(done, 5000);
    });
  }
  private rest() {
    if (this.busy || this.timer) return;
    for (const done of this.waiting.splice(0)) done();
  }

  private settle() {
    this.rest();
    if (this.settled) return;
    this.settled = true;
    this.onResults();
  }

  private done(m: FromCalc) {
    this.busy = false;
    if (m.kind === "failed") {
      // once more from the start; a workbook that breaks it twice keeps its last results
      this.worker?.terminate();
      this.worker = null;
      this.reload = ++this.failed < 3;
      this.settled = true;
    } else {
      this.failed = 0;
      if (this.fresh) for (const s of this.book.sheets) s.spills.clear();
      for (const { sheet, keys, values, spills } of m.results) {
        const s = this.book.sheet(this.order[sheet]!);
        if (!s) continue;
        keys.forEach((k, i) => {
          const [row, col] = unkey(k);
          if (isFormula(s.cells.get(row, col))) s.results.set(k, values[i]!);
        });
        // rows may have moved since: a fresh start is on its way then
        if (!this.reload)
          for (const { r, c, v } of spills)
            if (v === null) s.spills.delete(s.key(r, c));
            else s.spills.set(s.key(r, c), v);
      }
      this.settled = true;
    }
    this.onResults();
    if (this.reload || this.dirty.size) this.later();
    this.rest();
  }
}

const blank = (sheet: number): Cells => ({ sheet, r: [], c: [], v: [], formulas: [] });
