import {
  addChart,
  Book,
  type Cell,
  type Clip,
  dropChart,
  inside,
  type Rect,
  rectOf,
  type Sheet,
  span,
} from "@arture/sheet";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { z } from "zod";
import { Calc } from "./calc/calc";
import { Editing } from "./editing";

export type Selection = {
  // the cell that is typed into, and the corner across from it in the last area
  at: Cell;
  head: Cell;
  areas: Rect[];
};
const HOME: Selection = {
  at: { r: 0, c: 0 },
  head: { r: 0, c: 0 },
  areas: [rectOf({ r: 0, c: 0 })],
};
type View = { sel: Selection; x: number; y: number };

// one open workbook and what is being done with it, with nothing from react
export class Session {
  readonly book: Book;
  readonly calc: Calc;
  readonly editing: Editing;
  zoom = 1;
  // what was copied, while its edge still walks
  clip: Clip | null = null;
  // a chosen chart, instead of cells
  chart: string | null = null;
  find: { hits: Cell[]; at: number } | null = null;
  // the grid moves to it when it is asked to
  reveal: (c: Cell) => void = () => {};
  focus: () => void = () => {};
  private active = "";
  private views = new Map<string, View>();
  private listeners = new Set<() => void>();
  private version = 0;
  private off: (() => void)[] = [];

  constructor(
    readonly id: string,
    readonly ydoc: Y.Doc,
    private store: IndexeddbPersistence | null,
  ) {
    this.book = new Book(ydoc);
    if (!this.book.sheets.length) {
      this.book.addSheet();
      this.book.history.clear();
    }
    this.active = this.book.sheets.find((s) => !s.hidden)!.id;
    this.editing = new Editing(this);
    this.calc = new Calc(this.book, () => this.calculated());
    const { history } = this.book;
    history.on("stack-item-added", ({ stackItem, type }: StackEvent) => {
      if (type === "undo" && !stackItem.meta.has("at"))
        stackItem.meta.set("at", { sheet: this.active, sel: this.sel });
    });
    history.on("stack-item-popped", ({ stackItem, type }: StackEvent) => {
      const was = stackItem.meta.get("at") as { sheet: string; sel: Selection } | undefined;
      const stack = type === "undo" ? history.redoStack : history.undoStack;
      if (was) stack.at(-1)?.meta.set("at", was);
      if (!was || !this.book.sheet(was.sheet)) return;
      this.active = was.sheet;
      this.select(was.sel.areas, was.sel.at, was.sel.head);
      this.reveal(was.sel.at);
    });
    this.off.push(
      this.book.onChange(() => {
        if (!this.book.sheet(this.active) || this.sheet.hidden)
          this.active = this.book.sheets.find((s) => !s.hidden)?.id ?? this.active;
        this.changed();
      }),
    );
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
  getVersion = () => this.version;
  changed = () => {
    this.version++;
    for (const l of this.listeners) l();
  };

  get sheet(): Sheet {
    return this.book.sheet(this.active)!;
  }
  get view(): View {
    let v = this.views.get(this.active);
    if (!v) {
      v = { sel: HOME, x: 0, y: 0 };
      this.views.set(this.active, v);
    }
    return v;
  }
  get sel(): Selection {
    return this.view.sel;
  }
  // the last chosen area, which most things are done to
  get area(): Rect {
    return this.sel.areas.at(-1)!;
  }

  open(id: string) {
    if (id === this.active) return;
    if (!this.editing.pointing) this.editing.finish();
    this.active = id;
    this.chart = null;
    this.find = null;
    this.changed();
  }

  // areas grow to take in whole merged cells
  whole(b: Rect): Rect {
    let all = b;
    for (let again = true; again; ) {
      again = false;
      for (const m of this.sheet.merges) {
        const next = span(all, m);
        if (m.r0 > all.r1 || m.r1 < all.r0 || m.c0 > all.c1 || m.c1 < all.c0) continue;
        if (next.r0 < all.r0 || next.c0 < all.c0 || next.r1 > all.r1 || next.c1 > all.c1) {
          all = next;
          again = true;
        }
      }
    }
    return all;
  }
  select(areas: Rect[], at: Cell, head: Cell = at) {
    this.view.sel = { at, head, areas };
    this.chart = null;
    this.changed();
  }
  // one cell, or everything from the active one to there
  go(to: Cell, extend = false) {
    const { rows, cols } = this.sheet;
    const cell = {
      r: Math.min(rows.count - 1, Math.max(0, to.r)),
      c: Math.min(cols.count - 1, Math.max(0, to.c)),
    };
    const { at, areas } = this.sel;
    if (extend) this.select([...areas.slice(0, -1), this.whole(rectOf(at, cell))], at, cell);
    else {
      const m = this.sheet.mergeAt(cell.r, cell.c);
      const home = m ? { r: m.r0, c: m.c0 } : cell;
      this.select([this.whole(rectOf(home))], home);
    }
    this.reveal(cell);
  }
  // inside the chosen area, one after the other
  step(by: 1 | -1, down: boolean) {
    const b = this.area;
    const { at } = this.sel;
    const { rowTrack, colTrack } = this.sheet;
    const m = this.sheet.mergeAt(at.r, at.c);
    const single = m ? m.r0 === b.r0 && m.r1 === b.r1 && m.c0 === b.c0 && m.c1 === b.c1 : false;
    if (single || (b.r0 === b.r1 && b.c0 === b.c1)) {
      const edge = by > 0 ? { r: m?.r1 ?? at.r, c: m?.c1 ?? at.c } : at;
      return this.go(
        down
          ? { r: rowTrack.next(edge.r, by), c: at.c }
          : { r: at.r, c: colTrack.next(edge.c, by) },
      );
    }
    let { r, c } = at;
    if (down) {
      r += by;
      if (r > b.r1 || r < b.r0) [r, c] = [by > 0 ? b.r0 : b.r1, c + by];
      if (c > b.c1 || c < b.c0) c = by > 0 ? b.c0 : b.c1;
    } else {
      c += by;
      if (c > b.c1 || c < b.c0) [c, r] = [by > 0 ? b.c0 : b.c1, r + by];
      if (r > b.r1 || r < b.r0) r = by > 0 ? b.r0 : b.r1;
    }
    this.view.sel = { ...this.sel, at: { r, c } };
    this.changed();
    this.reveal({ r, c });
  }
  // on after typing: down with enter, right with tab; enter after tabs goes back to where they began
  private tabs: Cell | null = null;
  leave(down: boolean, by: 1 | -1) {
    const { at } = this.sel;
    const b = this.area;
    if (b.r0 !== b.r1 || b.c0 !== b.c1) return this.step(by, down);
    const home = this.tabs?.r === at.r && this.tabs.c <= at.c ? this.tabs : null;
    if (!down) {
      this.step(by, false);
      this.tabs = home ?? (by > 0 ? at : null);
      return;
    }
    if (home && by > 0) this.select([rectOf({ r: at.r, c: home.c })], { r: at.r, c: home.c });
    this.tabs = null;
    this.step(by, true);
  }
  has(r: number, c: number) {
    return this.sel.areas.some((b) => inside(b, r, c));
  }

  undo() {
    this.editing.drop();
    this.book.history.undo();
  }
  redo() {
    this.editing.drop();
    this.book.history.redo();
  }

  addChart(type: Parameters<typeof addChart>[2]["type"]) {
    const { sheet } = this;
    const b = sheet.trimmed(this.block(this.area)) ?? this.area;
    const [x, y] = [sheet.colTrack.start(b.c1 + 1) + 24, sheet.rowTrack.start(b.r0) + 24];
    this.chart = addChart(this.book, sheet, { type, range: b, x, y });
    this.changed();
    this.reveal({ r: b.r0 + 14, c: b.c1 + 5 });
  }
  dropChart() {
    if (this.chart) dropChart(this.book, this.sheet, this.chart);
    this.chart = null;
    this.changed();
  }
  // a single cell stands for everything written around it
  block(b: Rect): Rect {
    const { sheet } = this;
    const m = sheet.mergeAt(b.r0, b.c0);
    if (b.r0 !== b.r1 || b.c0 !== b.c1) if (!m || m.r1 !== b.r1 || m.c1 !== b.c1) return b;
    const { rows, cols } = sheet.used;
    const all = { ...b };
    const row = (r: number) => {
      if (r < 0 || r >= rows) return false;
      for (let c = Math.max(0, all.c0 - 1); c <= Math.min(cols - 1, all.c1 + 1); c++)
        if (sheet.content(r, c) !== undefined) return true;
      return false;
    };
    const col = (c: number) => {
      if (c < 0 || c >= cols) return false;
      for (let r = Math.max(0, all.r0 - 1); r <= Math.min(rows - 1, all.r1 + 1); r++)
        if (sheet.content(r, c) !== undefined) return true;
      return false;
    };
    for (let more = true; more; ) {
      more = false;
      while (row(all.r0 - 1)) [all.r0, more] = [all.r0 - 1, true];
      while (row(all.r1 + 1)) [all.r1, more] = [all.r1 + 1, true];
      while (col(all.c0 - 1)) [all.c0, more] = [all.c0 - 1, true];
      while (col(all.c1 + 1)) [all.c1, more] = [all.c1 + 1, true];
    }
    return all;
  }

  private keep = 0;
  // the results stay with the document, so it opens with them next time
  private calculated() {
    for (const s of this.book.sheets) if (s.filter) s.forget("filteredOut", "rowTrack");
    this.changed();
    clearTimeout(this.keep);
    this.keep = window.setTimeout(() => {
      // the store says it takes words only, but keeps anything
      const all: unknown = this.book.sheets.map((s) => [s.id, [...s.results]]);
      void this.store?.set(RESULTS, all as string);
    }, 800);
  }

  close() {
    for (const off of this.off) off();
    this.calc.close();
    clearTimeout(this.keep);
    void this.store?.destroy();
    this.ydoc.destroy();
  }
}
const RESULTS = "results";
const Result = z.union([z.number(), z.string(), z.boolean(), z.object({ error: z.string() })]);
const Kept = z.array(z.tuple([z.string(), z.array(z.tuple([z.string(), Result]))]));
type StackEvent = { stackItem: { meta: Map<unknown, unknown> }; type: "undo" | "redo" };

export const storeName = (id: string) => `arture:doc:${id}`;
export async function openSession(id: string): Promise<Session> {
  const doc = new Y.Doc();
  const store = new IndexeddbPersistence(storeName(id), doc);
  await store.whenSynced;
  const kept = Kept.safeParse(await store.get(RESULTS));
  const session = new Session(id, doc, store);
  for (const [sheet, results] of kept.data ?? [])
    for (const [key, v] of results) session.book.sheet(sheet)?.results.set(key, v);
  return session;
}
