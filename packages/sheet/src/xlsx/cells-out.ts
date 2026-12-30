import { colName, type Rect, rectName } from "../a1";
import { isError, isFormula, type Result, type Sheet } from "../sheet";
import { marked } from "./formula-out";
import type { Looks } from "./styles-out";
import { encoded } from "./xml";

export class Strings {
  private at = new Map<string, number>();
  uses = 0;
  of(s: string) {
    this.uses++;
    let n = this.at.get(s);
    if (n === undefined) {
      n = this.at.size;
      this.at.set(s, n);
    }
    return n;
  }
  get all() {
    return [...this.at.keys()];
  }
}

// excel refuses a file with more letters than this in a cell
const LONGEST = 32_767;

// how far a result reaches past its own cell
function reach(sheet: Sheet, r: number, c: number): Rect | null {
  const spilled = (y: number, x: number) =>
    sheet.content(y, x) === undefined && sheet.spills.has(sheet.key(y, x));
  let [r1, c1] = [r, c];
  while (spilled(r, c1 + 1)) c1++;
  while (spilled(r1 + 1, c)) r1++;
  return r1 === r && c1 === c ? null : { r0: r, r1, c0: c, c1 };
}

function result(v: Result | null | undefined): [kind: string, text: string] {
  if (v === null || v === undefined) return ["", ""];
  if (typeof v === "number") return ["", String(v)];
  if (typeof v === "string") return ["str", encoded(v)];
  if (typeof v === "boolean") return ["b", v ? "1" : "0"];
  return ["e", encoded(v.error)];
}

// every cell with something in it or a look of its own, row by row
export function* rowsOut(sheet: Sheet, looks: Looks, strings: Strings): Iterable<string> {
  const { rows, cols, rowTrack } = sheet;
  const by: number[][] = [];
  const see = (row: string, col: string) => {
    const [r, c] = [rows.index(row), cols.index(col)];
    if (r < 0 || c < 0) return;
    const list = by[r];
    if (list) list.push(c);
    else by[r] = [c];
  };
  sheet.cells.each(see);
  sheet.looks.each((row, col) => row && col && see(row, col));
  // rows with a size or a look and nothing in them
  const sized = sheet.part<number | [number]>("sizes");
  for (const map of [sized, sheet.part("hide"), sheet.looks.map])
    for (const key of map.keys()) {
      const id =
        map === sheet.looks.map
          ? (/^([^,#]+),$/.exec(key)?.[1] ?? "")
          : key[0] === "r"
            ? key.slice(1)
            : "";
      const r = id ? rows.index(id) : -1;
      if (r >= 0) by[r] ??= [];
    }
  const usual = sized.get("r") as number | undefined;
  for (const key in by) {
    const r = Number(key);
    const list = [...new Set(by[r])].sort((a, b) => a - b);
    const id = rows.id(r);
    const px = sized.get(`r${id}`);
    const tall = typeof px === "number" ? px : (px?.[0] ?? usual);
    const wide = sheet.looks.map.get(`${id},`);
    let line = `<row r="${r + 1}"`;
    if (tall) line += ` ht="${(tall * 3) / 4}" customHeight="1"`;
    if (!rowTrack.sizeOf(r)) line += ' hidden="1"';
    if (wide) line += ` s="${looks.of(sheet.style(r, cols.count - 1))}" customFormat="1"`;
    line += ">";
    for (const c of list) line += cell(sheet, r, c, looks, strings);
    yield `${line}</row>`;
  }
}

function cell(sheet: Sheet, r: number, c: number, looks: Looks, strings: Strings): string {
  const look = looks.of(sheet.style(r, c));
  const head = `<c r="${colName(c)}${r + 1}"${look ? ` s="${look}"` : ""}`;
  const v = sheet.content(r, c);
  if (v === undefined) return look ? `${head}/>` : "";
  if (typeof v === "number") return `${head}><v>${v}</v></c>`;
  if (typeof v === "string") return `${head} t="s"><v>${strings.of(v.slice(0, LONGEST))}</v></c>`;
  if (typeof v === "boolean") return `${head} t="b"><v>${v ? 1 : 0}</v></c>`;
  if (!isFormula(v)) return "";
  const now = sheet.value(r, c);
  const [kind, text] = result(now);
  const over = isError(now) ? null : reach(sheet, r, c);
  const how = over ? ` t="array" ref="${rectName(over)}"` : "";
  const f = `<f${how}>${encoded(marked(sheet.input(r, c)))}</f>`;
  return `${head}${kind && ` t="${kind}"`}>${f}${text !== "" || kind ? `<v>${text}</v>` : ""}</c>`;
}
