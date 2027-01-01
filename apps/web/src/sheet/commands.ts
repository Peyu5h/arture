import { CHART_TYPES, copySheet, FORMATS, freeze, merge, unmerge } from "@arture/sheet";
import type { Command as Any } from "@/lib/command";
import {
  add,
  drop,
  erase,
  eraseLooks,
  fillOver,
  format,
  hideChosen,
  sortBy,
  sumUp,
  toggle,
} from "./actions";
import { CHARTS, turnFilter } from "./bar/data";
import { copyChosen, pasteFrom } from "./clipboard";
import { PANELS, type Panel } from "./panels/list";
import type { Session } from "./session";

export type Desk = {
  s: Session;
  find: (replacing: boolean) => void;
  show: (panel: Panel) => void;
  library: () => void;
};
export const GROUPS = ["Edit", "Insert", "Format", "Data", "View"] as const;
type Group = (typeof GROUPS)[number];
type Row = [id: string, label: string, run: (s: Session, desk: Desk) => void, keys?: string];

const ASKS = ["find", "replace", "values", "templates", "note"];
const commands = (group: Group, rows: Row[]): Any<Desk, Group>[] =>
  rows.map(([id, label, run, keys]) => ({
    id,
    label,
    group,
    keys,
    asks: ASKS.includes(id) || id.startsWith("panel-"),
    run: (d) => run(d.s, d),
  }));

const keep = (s: Session, rows: number, cols: number) =>
  s.book.edit(() => {
    freeze(s.book, s.sheet, "rows", rows);
    freeze(s.book, s.sheet, "cols", cols);
  });

export const COMMANDS: Any<Desk, Group>[] = [
  ...commands("Edit", [
    ["undo", "Undo", (s) => s.undo(), "Mod Z"],
    ["redo", "Redo", (s) => s.redo(), "Mod Shift Z"],
    ["copy", "Copy", (s) => copyChosen(s), "Mod C"],
    ["cut", "Cut", (s) => copyChosen(s, true), "Mod X"],
    ["values", "Paste values only", (s) => void pasteFrom(s, true), "Mod Shift V"],
    ["down", "Fill down", (s) => fillOver(s, true), "Mod D"],
    ["right", "Fill right", (s) => fillOver(s, false), "Mod R"],
    ["clear", "Clear contents", erase, "Delete"],
    ["find", "Find", (_, d) => d.find(false), "Mod F"],
    ["replace", "Find and replace", (_, d) => d.find(true), "Mod H"],
  ]),
  ...commands("Insert", [
    ["row-above", "Row above", (s) => add(s, "rows")],
    ["row-below", "Row below", (s) => add(s, "rows", true)],
    ["col-left", "Column to the left", (s) => add(s, "cols")],
    ["col-right", "Column to the right", (s) => add(s, "cols", true)],
    ["drop-rows", "Delete the rows", (s) => drop(s, "rows")],
    ["drop-cols", "Delete the columns", (s) => drop(s, "cols")],
    ["note", "Note or link", (s) => s.note(), "Shift F2"],
    ...CHART_TYPES.map((t): Row => [`chart-${t}`, `Chart: ${CHARTS[t]}`, (s) => s.addChart(t)]),
    ["sheet", "New sheet", (s) => s.open(s.book.addSheet())],
    ["templates", "Sheet from a template", (_, d) => d.library()],
    ["copy-sheet", "Copy of this sheet", (s) => s.open(copySheet(s.book, s.sheet))],
  ]),
  ...commands("Format", [
    ["bold", "Bold", (s) => toggle(s, "bold"), "Mod B"],
    ["italic", "Italic", (s) => toggle(s, "italic"), "Mod I"],
    ["underline", "Underline", (s) => toggle(s, "underline"), "Mod U"],
    ["strike", "Strike through", (s) => toggle(s, "strike"), "Mod 5"],
    ["wrap", "Wrap words", (s) => toggle(s, "wrap")],
    ["number", "Number", (s) => format(s, FORMATS.number), "Mod Shift 1"],
    ["date", "Date", (s) => format(s, FORMATS.date), "Mod Shift 3"],
    ["currency", "Currency", (s) => format(s, FORMATS.currency), "Mod Shift 4"],
    ["percent", "Percent", (s) => format(s, FORMATS.percent), "Mod Shift 5"],
    ["merge", "Merge cells", (s) => merge(s.book, s.sheet, s.area)],
    ["split", "Split cells", (s) => unmerge(s.book, s.sheet, s.area)],
    ["plain", "Clear formatting", eraseLooks],
  ]),
  ...commands("Data", [
    ["sum", "Sum", sumUp, "Alt ="],
    ["sort", "Sort A to Z", (s) => sortBy(s, false)],
    ["sort-down", "Sort Z to A", (s) => sortBy(s, true)],
    ["filter", "Filter", turnFilter, "Mod Shift L"],
  ]),
  ...commands("View", [
    ...PANELS.map(({ id, label }): Row => [`panel-${id}`, label, (_, d) => d.show(id)]),
    ["freeze-row", "Keep the first row in view", (s) => keep(s, 1, 0)],
    ["freeze-col", "Keep the first column in view", (s) => keep(s, 0, 1)],
    ["freeze-none", "Keep nothing in view", (s) => keep(s, 0, 0)],
    ["hide-rows", "Hide the rows", (s) => hideChosen(s, "rows", true)],
    ["hide-cols", "Hide the columns", (s) => hideChosen(s, "cols", true)],
  ]),
];

// keys that are no action of their own
export const KEYS = [
  [
    "Move",
    [
      ["To the edge of what is filled", "Mod Arrows"],
      ["Choose more", "Shift Arrows"],
      ["First cell of the sheet", "Mod Home"],
      ["Last cell in use", "Mod End"],
      ["Next sheet", "Mod PageDown"],
      ["Whole column", "Ctrl Space"],
      ["Whole row", "Shift Space"],
      ["Everything", "Mod A"],
    ],
  ],
  [
    "Type",
    [
      ["Edit the cell", "F2"],
      ["New line in the cell", "Alt Enter"],
      ["Into every chosen cell", "Mod Enter"],
      ["Fix a reference with $", "F4"],
      ["Open the choices of a cell", "Alt Down"],
      ["Tick a box", "Space"],
      ["Today", "Mod ;"],
      ["The time", "Mod Shift ;"],
      ["Insert rows or columns", "Mod Alt ="],
      ["Delete rows or columns", "Mod Alt -"],
    ],
  ],
] as const;
