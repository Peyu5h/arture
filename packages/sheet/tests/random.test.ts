import { expect, it } from "vitest";
import * as Y from "yjs";
import {
  addChart,
  Book,
  border,
  chartData,
  clear,
  copySheet,
  fill,
  freeze,
  hide,
  insert,
  merge,
  move,
  moveSheet,
  paste,
  type Rect,
  remove,
  removeSheet,
  rename,
  replace,
  resize,
  restyle,
  type Sheet,
  setFilter,
  setTable,
  sort,
  take,
  type,
  unmerge,
} from "../src";
import { readXlsx, writeXlsx } from "../src/xlsx";

// the same numbers for the same seed
function dice(seed: number) {
  let x = seed;
  return (n: number) => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

// everything one could see in a book
function seen(book: Book) {
  return book.sheets.map((s) => {
    const cells: string[] = [];
    for (let r = 0; r < 45; r++)
      for (let c = 0; c < 14; c++) {
        const [text, style] = [s.input(r, c), s.style(r, c)];
        const look = JSON.stringify(Object.entries(style).sort());
        if (text || look !== "[]") cells.push(`${r},${c} ${text} ${look}`);
      }
    const sizes = (["rowTrack", "colTrack"] as const).map((t) =>
      Array.from({ length: 40 }, (_, i) => s[t].sizeOf(i)).join(),
    );
    const used = { ...s.used };
    const { name, hidden, frozen, merges, tables, charts, filter } = s;
    return { name, hidden, frozen, used, merges, tables, charts, filter, cells, sizes };
  });
}

function opened(doc: Y.Doc) {
  const again = new Y.Doc();
  Y.applyUpdate(again, Y.encodeStateAsUpdate(doc));
  return new Book(again, size);
}

const WORDS = ["1", "-2.5", "12%", "$4.20", "5/1/2026", "red", "Red cup", "TRUE", "'007", "9:30"];
const SUMS = ["=A1+B2", "=SUM(A1:C9)", "=SUM(B:B)", "=$A$3*2", "=SUM(3:4)", "=IF(D4>1,C3,E5)"];

function turn(book: Book, n: (k: number) => number): [name: string, () => unknown] {
  const { sheets } = book;
  const s: Sheet = sheets[n(sheets.length)]!;
  const r0 = n(24);
  const c0 = n(9);
  const b: Rect = { r0, r1: r0 + n(6), c0, c1: c0 + n(4) };
  const side = n(2) ? "rows" : "cols";
  const most = side === "rows" ? 24 : 9;
  const all: [string, () => unknown][] = [
    ["type", () => type(book, s, [{ r: r0, c: c0, text: WORDS[n(WORDS.length)]! }])],
    ["formula", () => type(book, s, [{ r: r0, c: c0, text: SUMS[n(SUMS.length)]! }])],
    [
      "other sheet",
      () => {
        const text = `=SUM('${sheets[n(sheets.length)]!.name}'!A1:B${2 + n(9)})`;
        type(book, s, [{ r: r0, c: c0, text }]);
      },
    ],
    ["clear", () => clear(book, s, [b])],
    ["insert", () => insert(book, s, side, n(most), 1 + n(3))],
    ["remove", () => remove(book, s, side, n(most), 1 + n(3))],
    ["move", () => move(book, s, side, n(most), 1 + n(3), n(most))],
    ["style", () => restyle(book, s, [b], n(3) ? { bold: true } : { fill: "#ffeeaa" })],
    ["plain", () => restyle(book, s, [b], { bold: null, fill: null })],
    [
      "wide style",
      () => restyle(book, s, [{ r0: 0, r1: s.rows.count - 1, c0, c1: c0 }], { italic: true }),
    ],
    [
      "tall style",
      () => restyle(book, s, [{ r0, r1: r0, c0: 0, c1: s.cols.count - 1 }], { size: 18 }),
    ],
    ["border", () => border(book, s, b, n(2) ? "outer" : "all", { w: "thin" })],
    ["merge", () => merge(book, s, b)],
    ["unmerge", () => unmerge(book, s, b)],
    ["sort", () => sort(book, s, b, [{ c: b.c0, down: !n(2) }])],
    ["fill", () => fill(book, s, b, { ...b, r1: b.r1 + 1 + n(5) })],
    [
      "paste",
      () => {
        const to = sheets[n(sheets.length)]!;
        const [r, c] = [n(24), n(9)];
        paste(book, to, { r0: r, r1: r, c0: c, c1: c }, take(s, b, !n(3)));
      },
    ],
    ["resize", () => resize(book, s, side, [[n(most), 20 + n(90)]])],
    ["hide", () => hide(book, s, side, n(most), 1 + n(2), !!n(2))],
    ["freeze", () => freeze(book, s, side, n(3))],
    ["table", () => setTable(book, s, b, n(3) ? "blue" : null)],
    ["filter", () => setFilter(book, s, n(3) ? b : null)],
    ["chart", () => addChart(book, s, { type: "line", range: b, x: n(400), y: n(300) })],
    ["replace", () => replace(book, s, [{ r: r0, c: c0 }], { text: "red" }, "blue")],
    ["add sheet", () => sheets.length < 4 && book.addSheet(undefined, s)],
    ["copy sheet", () => sheets.length < 4 && copySheet(book, s)],
    ["remove sheet", () => removeSheet(book, s)],
    ["move sheet", () => moveSheet(book, s, n(sheets.length))],
    ["rename", () => rename(book, s, `It's ${n(50)}`)],
  ];
  return all[n(all.length)]!;
}

const seeds = Array.from({ length: Number(process.env.SEEDS ?? 4) }, (_, i) => i + 1);
const size = { rows: 400, cols: 60 };
function begin(seed: number) {
  const doc = new Y.Doc();
  const book = new Book(doc, size);
  book.addSheet("One");
  book.history.clear();
  return { doc, book, n: dice(seed * 7919) };
}

it.each(seeds)("undo, redo and opening again bring back the same book, seed %i", (seed) => {
  const { doc, book, n } = begin(seed);
  const steps = [seen(book)];
  const done: string[] = [];
  for (let i = 0; i < 60; i++) {
    const [name, act] = turn(book, n);
    const was = book.history.undoStack.length;
    act();
    if (book.history.undoStack.length === was) continue;
    expect(book.history.undoStack.length, `${name} is one step`).toBe(was + 1);
    done.push(name);
    steps.push(seen(book));
  }
  // what is remembered is what a fresh look finds
  expect(steps.at(-1), done.join()).toEqual(seen(opened(doc)));
  for (let i = steps.length - 2; i >= 0; i--) {
    book.history.undo();
    expect(seen(book), `back over ${done[i]}`).toEqual(steps[i]);
  }
  for (let i = 1; i < steps.length; i++) {
    book.history.redo();
    expect(seen(book), `again ${done[i - 1]}`).toEqual(steps[i]);
  }
});

it.each(seeds)("an excel file holds what the book held, seed %i", (seed) => {
  const { book, n } = begin(seed + 1000);
  const done: string[] = [];
  for (let i = 0; i < 60; i++) {
    const [name, act] = turn(book, n);
    act();
    done.push(name);
  }
  const back = new Book(new Y.Doc(), size);
  readXlsx(writeXlsx(book), back);
  const told = (b: Book) =>
    seen(b).map(({ name, hidden, frozen, merges, cells }, i) => ({
      name,
      hidden,
      frozen,
      merges: merges.map(({ r0, r1, c0, c1 }) => [r0, r1, c0, c1].join()).sort(),
      // one without numbers has nothing to draw
      charts: b.sheets[i]!.charts.filter((c) => chartData(b.sheets[i]!, c)).length,
      cells: cells.map((c) => c.replace(/ \[.*$/, "")),
    }));
  expect(told(back), done.join()).toEqual(told(book));
});
