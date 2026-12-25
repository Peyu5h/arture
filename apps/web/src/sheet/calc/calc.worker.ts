import { ERRORS, type Result } from "@arture/sheet";
import init, { Model } from "@ironcalc/wasm";
import type { Cells, FromCalc, Results, ToCalc } from "./protocol";

const ready = init();
// numbers come back as text, so they are asked for with every digit
const EXACT = "0.00000000000000E+0";
// only these can fill more than their own cell
const REACH = /[:{]|SEQUENCE|RANDARRAY|INDIRECT|OFFSET|LET|LAMBDA|MUNIT/i;

type Formula = { r: number; c: number; key: string; last: Result; reach: boolean };
let model: Model | null = null;
let formulas: Map<string, Formula>[] = [];
let spills: Map<string, Result>[] = [];

function start(names: string[]) {
  model?.free();
  model = new Model("sheet", "en", Intl.DateTimeFormat().resolvedOptions().timeZone, "en");
  names.forEach((_, i) => {
    if (i) model!.newSheet();
    // names that swap places must not meet on the way
    model!.renameSheet(i, `~${i}~`);
  });
  names.forEach((name, i) => {
    model!.renameSheet(i, name);
  });
  formulas = names.map(() => new Map());
  spills = names.map(() => new Map());
}

function write(m: Model, { sheet, r, c, v, formulas: added }: Cells) {
  const own = formulas[sheet]!;
  for (let i = 0; i < r.length; i++) {
    const [row, col, value] = [r[i]! + 1, c[i]! + 1, v[i]!];
    if (own.size) own.delete(`${r[i]},${c[i]}`);
    if (value === null) m.rangeClearContents(sheet, row, col, row, col);
    else {
      const text = typeof value === "boolean" ? String(value).toUpperCase() : String(value);
      m.setUserInput(sheet, row, col, typeof value === "string" ? `'${text}` : text);
    }
  }
  for (const f of added) {
    m.setUserInput(sheet, f.r + 1, f.c + 1, f.text);
    const at = { sheet, row: f.r + 1, column: f.c + 1, width: 1, height: 1 };
    m.updateRangeStyle(at, "num_fmt", EXACT);
    own.set(`${f.r},${f.c}`, { r: f.r, c: f.c, key: f.key, last: "", reach: REACH.test(f.text) });
  }
}

function read(m: Model, sheet: number, r: number, c: number): Result {
  const text = m.getFormattedCellValue(sheet, r + 1, c + 1);
  const type = m.getCellType(sheet, r + 1, c + 1);
  if (type === 16 || text in ERRORS) return { error: text === "#N/IMPL!" ? "#NIMPL!" : text };
  if (type === 4) return text === "TRUE";
  if (type !== 1) return text;
  const n = Number(text);
  // a spilled cell or a date brings a format of its own
  if (Number.isFinite(n) && /E/.test(text)) return n;
  m.updateRangeStyle({ sheet, row: r + 1, column: c + 1, width: 1, height: 1 }, "num_fmt", EXACT);
  return Number(m.getFormattedCellValue(sheet, r + 1, c + 1));
}

const same = (a: Result | undefined, b: Result) =>
  a === b || (typeof a === "object" && typeof b === "object" && a.error === b.error);

function results(m: Model): Results[] {
  return formulas.flatMap((own, sheet) => {
    const out: Results = { sheet, keys: [], values: [], spills: [] };
    const reached = new Map<string, Result>();
    for (const f of own.values()) {
      const now = read(m, sheet, f.r, f.c);
      if (!same(f.last, now) || f.last === "") {
        f.last = now;
        out.keys.push(f.key);
        out.values.push(now);
      }
      if (!f.reach) continue;
      const shape = m.getCellArrayStructure(sheet, f.r + 1, f.c + 1);
      if (typeof shape !== "object" || !("DynamicAnchor" in shape)) continue;
      const [w, h] = shape.DynamicAnchor;
      for (let i = 0; i < h; i++)
        for (let j = i ? 0 : 1; j < w; j++)
          reached.set(`${f.r + i},${f.c + j}`, read(m, sheet, f.r + i, f.c + j));
    }
    const old = spills[sheet]!;
    const tell = (at: string, v: Result | null) => {
      const [r, c] = at.split(",").map(Number) as [number, number];
      out.spills.push({ r, c, v });
    };
    for (const at of old.keys()) if (!reached.has(at)) tell(at, null);
    for (const [at, v] of reached) if (!same(old.get(at), v)) tell(at, v);
    spills[sheet] = reached;
    return out.keys.length || out.spills.length ? [out] : [];
  });
}

const reply = (m: FromCalc) => postMessage(m);
addEventListener("message", async (e: MessageEvent<ToCalc>) => {
  try {
    await ready;
    if (e.data.kind === "load") start(e.data.names);
    const m = model!;
    m.pauseEvaluation();
    for (const cells of e.data.cells) write(m, cells);
    m.resumeEvaluation();
    m.evaluate();
    reply({ kind: "done", results: results(m) });
  } catch (error) {
    // after a crash nothing in it can be trusted
    model = null;
    reply({ kind: "failed", error: String(error) });
  }
});
