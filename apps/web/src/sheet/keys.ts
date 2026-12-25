import { type Cell, FORMATS, type Rect, rectOf, type Sheet } from "@arture/sheet";
import { add, drop, erase, fillOver, format, sumUp, toggle } from "./actions";
import { turnFilter } from "./bar/data";
import type { Session } from "./session";
import type { GridView } from "./view/grid";
import { HEAD } from "./view/layout";

export type Asks = { find: (replace: boolean) => void; filter: (c: number) => void };
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};
const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

// to the last cell of a run of filled ones, or over a gap to the next
function edge(sheet: Sheet, from: Cell, [dr, dc]: readonly [number, number]): Cell {
  const { used, rowTrack, colTrack } = sheet;
  const down = dr !== 0;
  const by = (dr || dc) as 1 | -1;
  const track = down ? rowTrack : colTrack;
  const full = (i: number) => {
    const v = down ? sheet.value(i, from.c) : sheet.value(from.r, i);
    return v !== undefined && v !== "";
  };
  const most = down ? used.rows : used.cols;
  let i = down ? from.r : from.c;
  let next = track.next(i, by);
  const run = full(i) && next !== i && full(next);
  const end = by > 0 ? track.axis.count - 1 : 0;
  while (next !== i) {
    if (by > 0 && next >= most) {
      i = run ? i : end;
      break;
    }
    if (run && !full(next)) break;
    i = next;
    if (!run && full(i)) break;
    next = track.next(i, by);
  }
  return down ? { r: i, c: from.c } : { r: from.r, c: i };
}

// the keys of a grid while nothing is typed; true when it took one
export function onGridKey(s: Session, view: GridView, e: KeyboardEvent, ask: Asks): boolean {
  const { sheet, sel } = s;
  const mod = e.metaKey || e.ctrlKey;
  const from = e.shiftKey ? sel.head : sel.at;
  const arrow = ARROWS[e.key];
  if (arrow && !e.altKey) {
    const [dr, dc] = arrow;
    if (mod) s.go(edge(sheet, from, arrow), e.shiftKey);
    else {
      const m = e.shiftKey ? null : sheet.mergeAt(from.r, from.c);
      const r = dr > 0 && m ? m.r1 : from.r;
      const c = dc > 0 && m ? m.c1 : from.c;
      const to = {
        r: dr ? sheet.rowTrack.next(r, dr as 1) : from.r,
        c: dc ? sheet.colTrack.next(c, dc as 1) : from.c,
      };
      s.go(to, e.shiftKey);
    }
    return true;
  }
  if (e.altKey && e.key === "ArrowDown" && sheet.filter) {
    ask.filter(sel.at.c);
    return true;
  }
  const page = e.key === "PageDown" ? 1 : e.key === "PageUp" ? -1 : 0;
  if (page) {
    if (mod) nextSheet(s, page as 1);
    else {
      const { layout } = view;
      if (e.altKey) s.go({ r: from.r, c: from.c + page * 8 }, e.shiftKey);
      else {
        const px = sheet.rowTrack.start(from.r) + (page * (layout.h - HEAD - layout.fy)) / s.zoom;
        s.go({ r: sheet.rowTrack.find(Math.max(0, px)), c: from.c }, e.shiftKey);
      }
    }
    return true;
  }
  if (e.key === "Home") {
    s.go(mod ? { r: 0, c: 0 } : { r: from.r, c: 0 }, e.shiftKey);
    return true;
  }
  if (e.key === "End") {
    const { rows, cols } = sheet.used;
    let c = cols - 1;
    while (!mod && c > 0 && sheet.content(from.r, c) === undefined) c--;
    s.go({ r: mod ? Math.max(0, rows - 1) : from.r, c: Math.max(0, c) }, e.shiftKey);
    return true;
  }
  if (e.key === "Tab" || e.key === "Enter") {
    if (mod) return false;
    s.leave(e.key === "Enter", e.shiftKey ? -1 : 1);
    return true;
  }
  if (e.key === "F2") {
    s.editing.begin("cell");
    return true;
  }
  if (e.key === "Delete" || e.key === "Backspace") {
    if (mod) s.reveal(sel.at);
    else erase(s);
    return true;
  }
  if (e.key === "Escape") {
    s.clip = null;
    s.chart = null;
    s.find = null;
    s.changed();
    return true;
  }
  if (e.key === " " && (e.shiftKey || (mod && !mac) || e.ctrlKey)) {
    const b = s.area;
    const { rows, cols } = sheet;
    const all: Rect = { r0: 0, c0: 0, r1: rows.count - 1, c1: cols.count - 1 };
    s.select(
      [e.shiftKey ? { ...all, r0: b.r0, r1: b.r1 } : { ...all, c0: b.c0, c1: b.c1 }],
      sel.at,
    );
    return true;
  }
  if (e.altKey && !mod && e.key === "=") {
    sumUp(s);
    return true;
  }
  return mod && chord(s, e, ask);
}

function chord(s: Session, e: KeyboardEvent, ask: Asks): boolean {
  const key = e.key.toLowerCase();
  const { sheet, sel, area } = s;
  if (e.altKey) {
    const side = area.c0 === 0 && area.c1 >= sheet.cols.count - 1 ? "rows" : "cols";
    const wide = side === "rows" || (area.r0 === 0 && area.r1 >= sheet.rows.count - 1);
    if (e.code === "Equal") add(s, wide ? side : "rows");
    else if (e.code === "Minus") drop(s, wide ? side : "rows");
    else return false;
    return true;
  }
  const codes: Record<string, string | null> = {
    Digit1: FORMATS.number,
    Digit3: FORMATS.date,
    Digit4: FORMATS.currency,
    Digit5: FORMATS.percent,
    Backquote: null,
  };
  if (e.shiftKey && e.code in codes) {
    format(s, codes[e.code]!);
    return true;
  }
  const now = () => new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  const does: Record<string, () => void> = {
    b: () => toggle(s, "bold"),
    i: () => toggle(s, "italic"),
    u: () => toggle(s, "underline"),
    "5": () => toggle(s, "strike"),
    z: () => (e.shiftKey ? s.redo() : s.undo()),
    y: () => s.redo(),
    d: () => fillOver(s, true),
    r: () => fillOver(s, false),
    l: () => e.shiftKey && turnFilter(s),
    f: () => ask.find(false),
    h: () => ask.find(true),
    a: () => {
      const { rows, cols } = sheet;
      const b = sheet.trimmed(s.block(area));
      const same =
        b && b.r0 === area.r0 && b.r1 === area.r1 && b.c0 === area.c0 && b.c1 === area.c1;
      const all = { r0: 0, c0: 0, r1: rows.count - 1, c1: cols.count - 1 };
      s.select([b && !same && b.r1 + b.c1 > b.r0 + b.c0 ? b : all], sel.at);
    },
    ";": () => {
      const d = now();
      s.editing.begin("cell", `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`);
    },
    ":": () => s.editing.begin("cell", `${two(now().getHours())}:${two(now().getMinutes())}`),
  };
  // the browser keeps a new tab and reload unless there is something to fill
  if (key === "r" && area.c0 === area.c1) return false;
  const run = does[key];
  run?.();
  return !!run;
}

export function nextSheet(s: Session, by: 1 | -1) {
  const all = s.book.sheets.filter((x) => !x.hidden);
  const next = all[all.indexOf(s.sheet) + by];
  if (next) s.open(next.id);
}

// the keys while something is typed; true when it took one
export function onFieldKey(s: Session, e: KeyboardEvent): boolean {
  const { editing } = s;
  const o = editing.open;
  if (!o || e.isComposing) return false;
  const { help } = editing;
  const list = help && "list" in help ? help.list : null;
  const arrow = ARROWS[e.key];
  if (list && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    editing.pick = (editing.pick + arrow![0] + list.length) % list.length;
    s.changed();
    return true;
  }
  if (list && e.key === "Tab") {
    editing.accept(list[editing.pick]!);
    return true;
  }
  if (e.key === "Enter" || e.key === "Tab") {
    // a new line inside the cell
    if (e.key === "Enter" && e.altKey) {
      const text = `${o.text.slice(0, o.from)}\n${o.text.slice(o.to)}`;
      editing.type(text, o.from + 1);
      editing.moved++;
      s.changed();
      return true;
    }
    const all = e.key === "Enter" && (e.metaKey || e.ctrlKey);
    editing.finish(all);
    s.focus();
    if (!all) s.leave(e.key === "Enter", e.shiftKey ? -1 : 1);
    return true;
  }
  if (e.key === "Escape") {
    editing.drop();
    s.focus();
    return true;
  }
  if (e.key === "F4") {
    editing.fix();
    return true;
  }
  if (e.key === "F2") {
    o.over = !o.over;
    return true;
  }
  if (!arrow || e.metaKey || e.ctrlKey || e.altKey) return false;
  if (editing.pointing && (o.over || o.point)) {
    const { sheet } = s;
    const old = o.point ?? { at: o.at, head: o.at };
    const move = ({ r, c }: Cell) => ({
      r: arrow[0] ? sheet.rowTrack.next(r, arrow[0] as 1) : r,
      c: arrow[1] ? sheet.colTrack.next(c, arrow[1] as 1) : c,
    });
    const head = move(old.head);
    const at = e.shiftKey ? old.at : head;
    editing.point(at, head, s.whole(rectOf(at, head)));
    s.reveal(head);
    return true;
  }
  if (!o.over || o.where === "bar") return false;
  editing.finish();
  const { rowTrack, colTrack } = s.sheet;
  s.go({
    r: arrow[0] ? rowTrack.next(o.at.r, arrow[0] as 1) : o.at.r,
    c: arrow[1] ? colTrack.next(o.at.c, arrow[1] as 1) : o.at.c,
  });
  return true;
}
