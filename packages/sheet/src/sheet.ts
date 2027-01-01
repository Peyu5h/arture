import type * as Y from "yjs";
import { type Cell, inside, type Rect } from "./a1";
import { Axis, type AxisChange } from "./axis";
import { leftOut } from "./filter";
import { fromKept, keptRect, type Places, rectKept } from "./formula";
import { Grid, keyOf, unkey } from "./grid";
import { inputOf, type Value } from "./input";
import type { Note } from "./note";
import { written } from "./number";
import type { ChartSpec, Check, CheckSpec, FilterSpec, Rule, TableSpec } from "./specs";
import type { Style, StylePatch } from "./style";
import { Track } from "./track";

export type Content = Value | { f: string };
export type Result = Value | { error: string };
export const isFormula = (v: Content | null | undefined): v is { f: string } =>
  typeof v === "object" && v !== null;
export const isError = (v: Result | null | undefined): v is { error: string } =>
  typeof v === "object" && v !== null;

export const ROW = 24;
export const COL = 104;
// a manual size, or one that was fitted to what is inside
type Size = number | [number];
export type Saw = { rows: number; cols: number };

// one sheet as it stands: reads what is stored and remembers what was worked out from it
export class Sheet {
  readonly cells: Grid<Content>;
  readonly looks: Grid<StylePatch>;
  // what the formulas came to, by cell; those that fill more than their own cell reach over
  readonly results = new Map<string, Result>();
  readonly spills = new Map<string, Result>();
  private memo = new Map<string, unknown>();

  constructor(
    readonly id: string,
    readonly y: Y.Map<unknown>,
    private places: Places,
    private size: { rows: number; cols: number },
  ) {
    this.cells = new Grid(this.part("cells"));
    this.looks = new Grid(this.part("looks"));
  }

  part<T>(name: string) {
    return this.y.get(name) as Y.Map<T>;
  }
  private once<T>(name: string, make: () => T): T {
    if (!this.memo.has(name)) this.memo.set(name, make());
    return this.memo.get(name) as T;
  }
  forget(...names: string[]) {
    if (names.length) for (const n of names) this.memo.delete(n);
    else this.memo.clear();
  }

  get name() {
    return this.y.get("name") as string;
  }
  get order() {
    return this.y.get("order") as number;
  }
  get hidden() {
    return this.y.get("hidden") === true;
  }
  // rows and columns that stay in view
  get frozen(): Cell {
    return {
      r: (this.y.get("frozenRows") as number) ?? 0,
      c: (this.y.get("frozenCols") as number) ?? 0,
    };
  }

  get rows() {
    return this.once("rows", () => new Axis(this.size.rows, this.changes("rows")));
  }
  get cols() {
    return this.once("cols", () => new Axis(this.size.cols, this.changes("cols")));
  }
  private changes(which: "rows" | "cols") {
    return (this.y.get(which) as Y.Array<AxisChange>).toArray();
  }

  get rowTrack() {
    return this.once("rowTrack", () => this.track("r", this.rows, ROW, this.filteredOut()));
  }
  get colTrack() {
    return this.once("colTrack", () => this.track("c", this.cols, COL));
  }
  private track(kind: "r" | "c", axis: Axis, usual: number, out?: Set<number>) {
    const odd = new Map<number, number>();
    const sizes = this.part<Size>("sizes");
    for (const [key, v] of sizes.entries()) {
      const i = key[0] === kind && key.length > 1 ? axis.index(key.slice(1)) : -1;
      if (i >= 0) odd.set(i, typeof v === "number" ? v : v[0]);
    }
    for (const key of this.part<true>("hide").keys()) {
      const i = key[0] === kind ? axis.index(key.slice(1)) : -1;
      if (i >= 0) odd.set(i, 0);
    }
    if (out) for (const i of out) odd.set(i, 0);
    return new Track(axis, (sizes.get(kind) as number) ?? usual, odd);
  }

  key(r: number, c: number) {
    return keyOf(this.rows.id(r), this.cols.id(c));
  }
  content(r: number, c: number): Content | undefined {
    return this.cells.get(this.rows.id(r), this.cols.id(c));
  }
  // null while a formula has not been worked out yet
  value(r: number, c: number): Result | null | undefined {
    const row = this.rows.id(r);
    const col = this.cols.id(c);
    const v = this.cells.get(row, col);
    if (v !== undefined && !isFormula(v)) return v;
    const key = keyOf(row, col);
    return v ? (this.results.get(key) ?? null) : this.spills.get(key);
  }
  // what stands in the cell once it is opened
  input(r: number, c: number): string {
    const v = this.content(r, c);
    return isFormula(v) ? fromKept(v.f, this.id, this.places) : inputOf(v, this.style(r, c).format);
  }
  style(r: number, c: number): Style {
    const { map } = this.looks;
    // the size of such a map is counted anew every time it is asked for
    if (map.keys().next().done) return NONE;
    const row = this.rows.id(r);
    const col = this.cols.id(c);
    const own = this.looks.get(row, col);
    if (!this.broad) return (own as Style) ?? NONE;
    const wide = [map.get(","), map.get(keyOf("", col)), map.get(keyOf(row, ""))];
    if (!wide.some(Boolean)) return (own as Style) ?? NONE;
    const all = Object.assign({}, ...wide, own) as StylePatch;
    for (const [k, v] of Object.entries(all)) if (v === null) delete all[k as keyof Style];
    return all as Style;
  }
  // whether any whole row or column has a look, which most sheets go without
  private get broad() {
    return this.once("broad", () => [...this.looks.map.keys()].some(isBroad));
  }
  text(r: number, c: number): string {
    return said(this.value(r, c), this.style(r, c).format).text;
  }

  // how far anything has been written, and formatted
  get used(): Saw {
    return this.once("used", () => {
      const saw = { rows: 0, cols: 0 };
      this.cells.each((row, col) => this.see(saw, row, col));
      return saw;
    });
  }
  see(saw: Saw, row: string, col: string) {
    saw.rows = Math.max(saw.rows, this.rows.index(row) + 1);
    saw.cols = Math.max(saw.cols, this.cols.index(col) + 1);
  }
  // a chosen area cut down to where there is something
  trimmed(b: Rect): Rect | null {
    const { rows, cols } = this.used;
    const r1 = Math.min(b.r1, rows - 1);
    const c1 = Math.min(b.c1, cols - 1);
    return r1 < b.r0 || c1 < b.c0 ? null : { ...b, r1, c1 };
  }

  keep = (b: Rect) => rectKept(b, this.rows, this.cols);
  rect = (kept: string) => keptRect(kept, this.rows, this.cols);

  get merges(): (Rect & { id: string })[] {
    return this.once("merges", () => this.placed<string>("merges", (v) => v));
  }
  mergeAt(r: number, c: number) {
    return this.merges.find((m) => inside(m, r, c));
  }
  get tables(): (Rect & TableSpec & { id: string })[] {
    return this.once("tables", () => this.placed<TableSpec>("tables", (v) => v.range));
  }
  get charts(): (ChartSpec & { id: string })[] {
    // the newest one lies on top; a map alone may give them in another order next time
    return this.once("charts", () =>
      [...this.part<ChartSpec>("charts").entries()]
        .map(([id, v]) => ({ ...v, id }))
        .sort((a, b) => (a.id < b.id ? -1 : 1)),
    );
  }
  // those that paint cells, the one that wins first
  get rules(): (Rect & Rule & { id: string })[] {
    return this.once("rules", () =>
      this.placed<Rule>("rules", (v) => v.range).sort((a, b) => a.order - b.order),
    );
  }
  // what rules know of all their cells, until one of them changes
  get tallies(): Map<string, unknown> {
    return this.once("tallies", () => new Map());
  }
  get checks(): (Rect & Check & { id: string })[] {
    return this.once("checks", () => this.placed<Check>("checks", (v) => v.range));
  }
  checkAt(r: number, c: number): CheckSpec | undefined {
    return this.checks.find((k) => inside(k, r, c))?.check;
  }
  get notes(): (Cell & Note)[] {
    return this.once("notes", () =>
      [...(this.part<Note>("notes")?.entries() ?? [])].flatMap(([key, note]) => {
        const [row, col] = unkey(key);
        const [r, c] = [this.rows.index(row), this.cols.index(col)];
        return r < 0 || c < 0 ? [] : [{ ...note, r, c }];
      }),
    );
  }
  noteAt(r: number, c: number): Note | undefined {
    return this.part<Note>("notes")?.get(this.key(r, c));
  }
  get filter(): (Rect & FilterSpec) | null {
    return this.once("filter", () => {
      const f = this.y.get("filter") as FilterSpec | undefined;
      const b = f && this.rect(f.range);
      return f && b ? { ...f, ...b } : null;
    });
  }
  // kept until the filter is touched again, as a row that no longer fits should not jump away
  private filteredOut() {
    return this.once("filteredOut", () => (this.filter ? leftOut(this) : undefined));
  }

  private placed<T>(name: string, range: (v: T) => string) {
    // a sheet from before there were such things has no map for them
    return [...(this.part<T>(name)?.entries() ?? [])]
      .flatMap(([id, v]) => {
        const b = this.rect(range(v));
        return b
          ? [{ ...(typeof v === "object" ? (v as T & object) : ({} as T & object)), ...b, id }]
          : [];
      })
      .sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0 || (a.id < b.id ? -1 : 1));
  }
}
export const isBroad = (key: string) => key[0] === "," || key.at(-1) === ",";
const NONE: Style = Object.freeze({});

// a value the way it is shown, and the side it leans to
export function said(
  v: Result | null | undefined,
  format?: string,
): { text: string; color?: string } {
  if (v === null || v === undefined) return { text: "" };
  if (typeof v === "number") return written(v, format);
  if (typeof v === "string") return { text: v };
  return { text: typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : v.error };
}
