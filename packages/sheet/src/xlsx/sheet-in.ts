import { readRef, refRect, scan } from "../a1";
import type { Book } from "../book";
import { tidy } from "../edit/cells";
import { hang } from "../edit/notes";
import { shifted, toKept } from "../formula";
import { keyOf } from "../grid";
import type { Content, Result, Sheet } from "../sheet";
import type { ChartSpec, FilterSpec, Marks } from "../specs";
import type { StylePatch } from "../style";
import { type Read, readCells } from "./cells-in";
import { anchors, chartOf } from "./charts-in";
import { linksIn, notesIn } from "./notes";
import { checksIn, rulesIn } from "./rules-in";
import type { Files } from "./unpack";
import { all, down, kid, kids, type Node, parse } from "./xml";

export type Opened = {
  // formulas that could not be kept, only what they came to
  frozen: number;
  // kinds of things that were left out
  lost: string[];
};

// a formula without the marks files put before newer functions, and with names said in full
function cleaned(f: string, names: Map<string, string>): string | null {
  const text = f.replace(/_xl(fn|ws|pm|udf)\./g, "");
  let bad = false;
  const out = scan(text).map((t, i, list) => {
    if (t.text === "[") bad = true;
    if (t.kind !== "name" || list[i + 1]?.text === "!") return t.text;
    return names.get(t.text.toLowerCase()) ?? t.text;
  });
  return bad ? null : out.join("");
}

type Job = {
  files: Files;
  book: Book;
  looks: (StylePatch | null)[];
  // what rules put on cells, and the colours of the file
  marks: Marks[];
  theme: string[];
  strings: string[];
  names: Map<string, string>;
  done: Opened;
  from1904: number;
  sheet: Sheet;
  path: string;
};

export function readSheet(o: Job) {
  const { files, sheet, looks, done } = o;
  const xml = files.read(o.path) ?? "";
  // the cells can be millions; what stands around them is small
  const from = xml.search(/<(?:\w+:)?sheetData\b/);
  const to = xml.search(/<\/(?:\w+:)?sheetData>/);
  const root = parse(
    xml.slice(0, Math.max(0, from)) + (to < 0 ? "" : xml.slice(xml.indexOf(">", to) + 1)),
  );
  const page = kid(root, "worksheet");
  const read = readCells(to < 0 ? "" : xml.slice(from, to), o.strings, (look) => !looks[look]);
  sizes(sheet, page, read.rows, looks);
  write(o, read);
  const pane = down(page, "sheetViews", "sheetView", "pane")?.at;
  if (pane && /^frozen/.test(pane.state ?? "")) {
    if (Number(pane.ySplit)) sheet.y.set("frozenRows", Number(pane.ySplit));
    if (Number(pane.xSplit)) sheet.y.set("frozenCols", Number(pane.xSplit));
  }
  const area = (ref: string | undefined) => {
    const r = ref && readRef(ref);
    return r ? refRect(r) : null;
  };
  for (const m of kids(kid(page, "mergeCells"), "mergeCell")) {
    const b = area(m.at.ref);
    if (b) sheet.part<string>("merges").set(sheet.key(b.r0, b.c0), sheet.keep(b));
  }
  const near = files.near(o.path);
  const tables = [...near.values()].filter((r) => r.kind === "table");
  let filtered = area(kid(page, "autoFilter")?.at.ref);
  for (const t of tables) {
    const table = kid(files.tree(t.path), "table");
    const b = area(table?.at.ref);
    if (!b) continue;
    const style = kid(table, "tableStyleInfo")?.at.name ?? "";
    sheet.part("tables").set(sheet.key(b.r0, b.c0), { range: sheet.keep(b), tone: toneOf(style) });
    if (kid(table, "autoFilter")) filtered ??= b;
  }
  if (filtered) sheet.y.set("filter", { range: sheet.keep(filtered), by: {} } satisfies FilterSpec);
  if (!rulesIn(sheet, page, o.marks, o.theme)) note(done, "some colours that follow a rule");
  if (!checksIn(sheet, page)) note(done, "some rules for what may be typed");
  const told = [...near.values()].find((r) => r.kind === "comments");
  const talk = told && files.tree(told.path);
  const texts = talk ? notesIn(talk) : new Map<string, string>();
  const links = linksIn(page, (id) => near.get(id)?.to);
  for (const ref of new Set([...texts.keys(), ...links.keys()])) {
    const b = area(ref);
    if (b) hang(sheet, { r: b.r0, c: b.c0 }, { text: texts.get(ref), link: links.get(ref) });
  }
  sheet.forget();
  const drawing = [...near.values()].find((r) => r.kind === "drawing");
  if (drawing) charts(o, drawing.path);
}
const note = (done: Opened, what: string) => {
  if (!done.lost.includes(what)) done.lost.push(what);
};
const toneOf = (name: string) => {
  const n = Number(/Medium(\d+)/.exec(name)?.[1] ?? 0) % 7;
  return n === 2
    ? "blue"
    : n === 0 && name.includes("Medium")
      ? "green"
      : n === 5
        ? "amber"
        : n === 3
          ? "red"
          : "plain";
};

function sizes(sheet: Sheet, page: Node | undefined, rows: Read["rows"], looks: Job["looks"]) {
  const size = sheet.part<number>("sizes");
  const hide = sheet.part<true>("hide");
  const wide = sheet.looks.map as unknown as { set(k: string, v: StylePatch): void };
  for (const { at } of kids(kid(page, "cols"), "col")) {
    const [first, last] = [Number(at.min) - 1, Number(at.max) - 1];
    const look = looks[Number(at.style ?? 0)];
    const px = at.width && /^(1|true)$/.test(at.customWidth ?? "") ? Math.round(+at.width * 7) : 0;
    // to the very last column: said once for all
    const all = last - first > 1000;
    if (all && px && !first) size.set("c", px);
    if (all && look && !first) wide.set(",", look);
    for (let c = first; c <= Math.min(last, first + (all ? 100 : 1000)); c++) {
      const id = sheet.cols.id(c);
      if (px && !(all && !first)) size.set(`c${id}`, Math.max(20, px));
      if (/^(1|true)$/.test(at.hidden ?? "") && !all) hide.set(`c${id}`, true);
      if (look && !(all && !first)) wide.set(keyOf("", id), look);
    }
  }
  for (const { r, at } of rows) {
    const id = sheet.rows.id(r);
    if (at.ht && /^(1|true)$/.test(at.customHeight ?? ""))
      size.set(`r${id}`, Math.max(12, Math.round((+at.ht * 4) / 3)));
    if (/^(1|true)$/.test(at.hidden ?? "")) hide.set(`r${id}`, true);
    const look = looks[Number(at.s ?? 0)];
    if (look && /^(1|true)$/.test(at.customFormat ?? "")) wide.set(keyOf(id, ""), look);
  }
}

function write({ book, sheet, looks, names, done, from1904 }: Job, read: Read) {
  const at = (r: number, c: number) => keyOf(sheet.rows.id(r), sheet.cols.id(c));
  const results = new Map<string, Result>();
  for (const { r, c, v } of read.results) results.set(at(r, c), v);
  const kept = new Map<number, string | null>();
  const keep = (f: string) => {
    const clean = cleaned(f, names);
    return clean === null ? null : toKept(tidy(clean), sheet.id, book);
  };
  for (const [id, m] of read.masters) kept.set(id, keep(m.f));
  const formula = (
    v:
      | Exclude<Content, string | number | boolean>
      | { shared: { from: number; dr: number; dc: number } },
  ) => {
    if ("f" in v) return keep(v.f);
    const first = kept.get(v.shared.from);
    return first ? shifted(first, sheet.id, [v.shared.dr, v.shared.dc], book) : null;
  };
  for (const [c, list] of read.cells) {
    const first = list.findIndex((v) => v !== undefined);
    const col = sheet.cols.id(c);
    sheet.cells.fill(sheet.rows.spans(first, list.length - first), [col], (i) => {
      const v = list[first + i];
      if (v === undefined || typeof v !== "object") {
        const look = from1904 && typeof v === "number" ? read.looks.get(c)?.[first + i] : undefined;
        return look !== undefined && /[dy]/i.test(looks[look]?.format ?? "") ? +v! + from1904 : v;
      }
      const f = formula(v);
      if (f !== null) return { f };
      done.frozen++;
      const key = at(first + i, c);
      const was = results.get(key);
      results.delete(key);
      return typeof was === "object" ? was.error : was;
    });
  }
  for (const [k, v] of results) sheet.results.set(k, v);
  for (const [c, list] of read.looks) {
    const first = list.findIndex((v) => v !== undefined);
    sheet.looks.fill(sheet.rows.spans(first, list.length - first), [sheet.cols.id(c)], (i) => {
      const look = list[first + i];
      return look === undefined ? undefined : looks[look];
    });
  }
}

function charts({ files, sheet, done }: Job, path: string) {
  const root = files.tree(path);
  const near = files.near(path);
  if (!root) return;
  const { rowTrack, colTrack } = sheet;
  anchors(root).forEach(({ rel, at, size }, i) => {
    const tree = files.tree(near.get(rel)?.path);
    const chart = tree && chartOf(tree, sheet.name);
    if (!chart) {
      note(done, "some charts");
      return;
    }
    const [x, y] = [colTrack.start(at.c) + at.dx, rowTrack.start(at.r) + at.dy];
    const [w, h] =
      "w" in size
        ? [size.w, size.h]
        : [colTrack.start(size.c) + size.dx - x, rowTrack.start(size.r) + size.dy - y];
    const { range, skip, ...rest } = chart;
    sheet.part<ChartSpec>("charts").set(`file${String(i).padStart(3, "0")}`, {
      ...rest,
      ...(skip.length && { skip: skip.map((c) => sheet.cols.id(c)) }),
      range: sheet.keep(range),
      w: Math.max(160, w),
      h: Math.max(120, h),
      row: sheet.rows.id(at.r),
      col: sheet.cols.id(at.c),
      dx: at.dx,
      dy: at.dy,
    });
  });
  for (const _ of all(root, "pic")) note(done, "pictures");
}
