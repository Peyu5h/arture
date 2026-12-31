import {
  type Cell,
  type Entry,
  type Fn,
  functionOf,
  quoted,
  type Rect,
  rectName,
  refRect,
  refused,
  type Sheet,
  sayCheck,
  scan,
  suggest,
  type Token,
  type,
} from "@arture/sheet";
import { toast } from "@arture/ui";
import type { Session } from "./session";

export type Where = "cell" | "bar";
type Open = {
  sheet: string;
  at: Cell;
  text: string;
  from: number;
  to: number;
  // begun by typing over the cell: arrow keys then leave it instead of moving the caret
  over: boolean;
  where: Where;
  // the reference that was just pointed at, which the next click or arrow changes
  point: { from: number; to: number; at: Cell; head: Cell; sheet: string } | null;
  touched: boolean;
};
export type Marked = { token: Token; tone: number | null };
export const TONES = 6;

// the cell that is being typed into, wherever the caret is
export class Editing {
  open: Open | null = null;
  // goes up when the caret was moved from here and not by the person
  moved = 0;
  // the chosen line in the list of functions
  pick = 0;
  constructor(private s: Session) {}

  begin(where: Where, over?: string) {
    const { sheet, sel } = this.s;
    const text = over ?? sheet.input(sel.at.r, sel.at.c);
    this.open = {
      sheet: sheet.id,
      at: sel.at,
      text,
      from: text.length,
      to: text.length,
      over: over !== undefined,
      where,
      point: null,
      touched: over !== undefined,
    };
    this.pick = 0;
    this.moved++;
    if (text.startsWith("=")) this.s.calc.warm();
    this.s.changed();
  }
  type(text: string, from: number, to = from) {
    if (!this.open) return;
    if (text.startsWith("=") && !this.open.text.startsWith("=")) this.s.calc.warm();
    Object.assign(this.open, { text, from, to, point: null, touched: true });
    this.pick = 0;
    this.s.typed();
  }
  caret(from: number, to: number) {
    const o = this.open;
    if (!o || (o.from === from && o.to === to)) return;
    Object.assign(o, { from, to, point: null });
    this.s.typed();
  }
  switch(where: Where) {
    if (this.open) this.open.where = where;
  }

  // writes it down; `all` puts the same thing in every chosen cell
  finish(all = false) {
    const o = this.open;
    if (!o) return;
    this.open = null;
    const sheet = this.s.book.sheet(o.sheet);
    if (o.sheet !== this.s.sheet.id && sheet) this.s.open(o.sheet);
    if (sheet && o.touched) {
      if (all) this.fill(sheet, o);
      else if (o.text !== sheet.input(o.at.r, o.at.c))
        this.enter(sheet, [{ ...o.at, text: o.text }]);
    }
    this.s.changed();
  }
  private fill(sheet: Sheet, o: Open) {
    const areas = this.s.sel.areas.map((b) => (b.r1 - b.r0 > 5000 ? (sheet.trimmed(b) ?? b) : b));
    const entries = areas.flatMap((b) =>
      Array.from({ length: (b.r1 - b.r0 + 1) * (b.c1 - b.c0 + 1) }, (_, i) => {
        const w = b.c1 - b.c0 + 1;
        return { r: b.r0 + Math.floor(i / w), c: b.c0 + (i % w), text: o.text };
      }),
    );
    this.enter(sheet, entries);
  }
  // what a cell does not take is said, and what stood there stays
  private enter(sheet: Sheet, entries: Entry[]) {
    const fine = entries.filter((e) => !refused(sheet, e.r, e.c, e.text));
    const away = entries.find((e) => !fine.includes(e));
    const why = away && refused(sheet, away.r, away.c, away.text);
    if (why) toast(`“${away.text}” does not fit here`, { description: `${sayCheck(why)}.` });
    if (fine.length) type(this.s.book, sheet, fine);
  }
  drop() {
    if (!this.open) return;
    if (this.open.sheet !== this.s.sheet.id) {
      const { sheet } = this.open;
      this.open = null;
      this.s.open(sheet);
    }
    this.open = null;
    this.s.changed();
  }

  // whether a click on a cell would write it into the formula
  get pointing(): boolean {
    const o = this.open;
    if (!o?.text.startsWith("=") || o.from !== o.to) return false;
    if (o.point) return true;
    const before = o.text.slice(0, o.from).trimEnd();
    if ((before.match(/"/g)?.length ?? 0) % 2) return false;
    return /[=(,;+\-*/^&<>:{]$/.test(before);
  }
  point(at: Cell, head: Cell, b: Rect) {
    const o = this.open;
    if (!o) return;
    const { sheet } = this.s;
    const { from, to } = o.point ?? o;
    const text = sheet.id === o.sheet ? rectName(b) : `${quoted(sheet.name)}!${rectName(b)}`;
    o.text = o.text.slice(0, from) + text + o.text.slice(to);
    o.from = o.to = from + text.length;
    o.point = { from, to: o.to, at, head, sheet: sheet.id };
    o.touched = true;
    this.moved++;
    this.s.typed();
  }

  // $ in and out of the reference at the caret: A1 $A$1 A$1 $A1
  fix() {
    const o = this.open;
    const t =
      o && scan(o.text).find((x) => x.ref && x.at <= o.from && x.at + x.text.length >= o.from);
    if (!o || !t) return;
    const text = t.text.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)(?![^!]*!)/gi, (_, a, col, b, row) => {
      const n = (a ? 2 : 0) + (b ? 1 : 0);
      // none, both, row, column
      const [x, y] = n === 0 ? ["$", "$"] : n === 3 ? ["", "$"] : n === 1 ? ["$", ""] : ["", ""];
      return x + col + y + row;
    });
    o.text = o.text.slice(0, t.at) + text + o.text.slice(t.at + t.text.length);
    o.from = o.to = t.at + text.length;
    o.point = null;
    o.touched = true;
    this.moved++;
    this.s.typed();
  }

  // functions that start with what is typed, or the one the caret is inside of
  get help(): { list: Fn[]; from: number } | { fn: Fn; arg: number } | null {
    const o = this.open;
    if (!o?.text.startsWith("=") || o.from !== o.to || o.point) return null;
    const tokens = scan(o.text);
    const here = tokens.findLast((t) => t.at < o.from);
    if (here && /^(name|ref|call)$/.test(here.kind) && here.at + here.text.length === o.from) {
      const list = /^[a-z.]+\d*$/i.test(here.text) ? suggest(here.text) : [];
      if (list.length) return { list, from: here.at };
    }
    const open: { fn?: Fn; arg: number }[] = [];
    for (const [i, t] of tokens.entries()) {
      if (t.at >= o.from) break;
      const prev = tokens[i - 1];
      if (t.text === "(")
        open.push({ arg: 0, ...(prev?.kind === "call" && { fn: functionOf(prev.text) }) });
      else if (t.text === ")") open.pop();
      else if (t.text === "," && open.length) open.at(-1)!.arg++;
    }
    const { fn, arg } = open.findLast((x) => x.fn) ?? {};
    return fn ? { fn, arg: arg! } : null;
  }
  accept(fn: Fn) {
    const { help } = this;
    if (help && "list" in help) this.write(fn, help.from);
  }
  // puts a function where the caret is, and makes a formula of what is no formula yet
  write(fn: Fn, from = this.open?.from ?? 0) {
    const o = this.open;
    if (!o) return;
    const formula = o.text.startsWith("=");
    const before = formula ? o.text.slice(0, Math.max(1, from)) : "=";
    const after = formula ? o.text.slice(o.to).replace(/^\(/, "") : "";
    const text = `${before}${fn.name}(`;
    this.type(
      text + (fn.args.length || after ? after : ")"),
      text.length + (fn.args.length ? 0 : 1),
    );
    this.moved++;
    this.s.typed();
  }
}

// the parts of a formula with a colour for every different area it reads
export function marked(text: string): Marked[] {
  if (!text.startsWith("=")) return [];
  const seen = new Map<string, number>();
  return scan(text).map((token) => {
    if (!token.ref) return { token, tone: null };
    const key = token.text.replaceAll("$", "").toUpperCase();
    if (!seen.has(key)) seen.set(key, seen.size % TONES);
    return { token, tone: seen.get(key)! };
  });
}
// the areas of the sheet in view that a formula reads
export function readBy(s: Session): { b: Rect; tone: number }[] {
  const o = s.editing.open;
  if (!o) return [];
  return marked(o.text).flatMap(({ token, tone }) => {
    if (!token.ref || tone === null) return [];
    const on = token.ref.sheet === undefined ? o.sheet : s.book.idOf(token.ref.sheet);
    return on === s.sheet.id ? [{ b: refRect(token.ref), tone }] : [];
  });
}
