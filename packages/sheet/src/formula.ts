import { COLS, type End, type Rect, type Ref, ROWS, refName, scan } from "./a1";
import type { Axis } from "./axis";

// formulas are kept with the lasting names of the rows and columns they point at, between
// two marks, so nothing has to be rewritten when rows are added, deleted or moved
const MARK = "\u0001";
// what a formula needs to know about the sheets around it
export type Places = {
  // the axes of a sheet by its lasting name
  axes(sheet: string): { rows: Axis; cols: Axis } | undefined;
  idOf(name: string): string | undefined;
  nameOf(id: string): string | undefined;
};

type Kept = { sheet: string; a: string; b?: string };
const keep = ({ sheet, a, b }: Kept) => `${MARK}${sheet}!${a}${b ? `:${b}` : ""}${MARK}`;
function unkeep(s: string): Kept {
  const bang = s.indexOf("!");
  const [a, b] = s.slice(bang + 1).split(":");
  return { sheet: s.slice(0, bang), a: a!, ...(b !== undefined && { b }) };
}

const keepEnd = (e: End, { rows, cols }: { rows: Axis; cols: Axis }) =>
  `${e.ac ? "$" : ""}${e.c === undefined ? "" : cols.id(e.c)},${e.ar ? "$" : ""}${e.r === undefined ? "" : rows.id(e.r)}`;

// from what a person typed on a sheet to what is kept
export function toKept(text: string, on: string, places: Places): string {
  return scan(text.replaceAll(MARK, ""))
    .map((t) => {
      if (!t.ref) return t.text;
      const sheet = t.ref.sheet === undefined ? "" : places.idOf(t.ref.sheet);
      const axes = sheet === undefined ? undefined : places.axes(sheet || on);
      // a sheet that is not there stays as it was typed
      if (sheet === undefined || !axes) return t.text;
      const { a, b } = t.ref;
      return keep({ sheet, a: keepEnd(a, axes), ...(b && { b: keepEnd(b, axes) }) });
    })
    .join("");
}

type Side = { i?: number; dead: boolean; abs: boolean };
function side(s: string, axis: Axis): Side | null {
  const abs = s.startsWith("$");
  const id = abs ? s.slice(1) : s;
  if (!id) return { dead: false, abs };
  const at = axis.pos(id);
  return at && { i: at.i, dead: at.dead, abs };
}
// both ends along one axis; a lost end of a range moves in to the nearest one left
function ends(a: string, b: string | undefined, axis: Axis): [Side, Side] | null {
  const from = side(a, axis);
  const to = b === undefined ? from : side(b, axis);
  if (!from || !to) return null;
  if (b === undefined) return from.dead ? null : [from, from];
  if (from.i === undefined || to.i === undefined) return [from, to];
  // moved past each other
  const [lo, hi] = from.i <= to.i ? [from, to] : [to, from];
  const last = hi.i! - (hi.dead ? 1 : 0);
  if (lo.i! > last) return null;
  return [
    { ...lo, abs: from.abs },
    { ...hi, i: last, abs: to.abs },
  ];
}

// an area by the lasting names of its corners; a whole column has no rows, a whole row no columns
export function rectKept(b: Rect, rows: Axis, cols: Axis): string {
  const tall = b.r0 === 0 && b.r1 >= rows.count - 1;
  const wide = b.c0 === 0 && b.c1 >= cols.count - 1 && !tall;
  const corner = (r: number, c: number) => `${wide ? "" : cols.id(c)},${tall ? "" : rows.id(r)}`;
  return `${corner(b.r0, b.c0)}:${corner(b.r1, b.c1)}`;
}
export function keptRect(kept: string, rows: Axis, cols: Axis): Rect | null {
  const [a = "", b = ""] = kept.split(":");
  const [ac, ar] = a.split(",") as [string, string];
  const [bc, br] = b.split(",") as [string, string];
  const across = ends(ac, bc, cols);
  const down = ends(ar, br, rows);
  if (!across || !down) return null;
  return {
    r0: down[0].i ?? 0,
    r1: down[1].i ?? rows.count - 1,
    c0: across[0].i ?? 0,
    c1: across[1].i ?? cols.count - 1,
  };
}

export type Part = string | { ref: Ref; sheet: string } | { lost: true };
// a kept formula in its parts, each reference where its cells are now
export function partsOf(kept: string, on: string, places: Places): Part[] {
  return kept.split(MARK).map((s, i) => {
    if (i % 2 === 0) return s;
    const k = unkeep(s);
    const id = k.sheet || on;
    const axes = places.axes(id);
    if (!axes) return { lost: true };
    const [ac, ar] = k.a.split(",") as [string, string];
    const [bc, br] = (k.b?.split(",") ?? []) as [string?, string?];
    const cols = ends(ac, bc, axes.cols);
    const rows = ends(ar, br, axes.rows);
    if (!cols || !rows) return { lost: true };
    const end = (x: 0 | 1): End => ({
      ...(cols[x].i !== undefined && { c: cols[x].i }),
      ...(rows[x].i !== undefined && { r: rows[x].i }),
      ac: cols[x].abs,
      ar: rows[x].abs,
    });
    const ref: Ref = {
      ...(k.sheet && { sheet: places.nameOf(k.sheet) ?? "" }),
      a: end(0),
      ...(k.b !== undefined && { b: end(1) }),
    };
    return { ref, sheet: id };
  });
}

const write = (p: Part) => (typeof p === "string" ? p : "ref" in p ? refName(p.ref) : "#REF!");
// a kept formula the way it is written on the sheet today
export const fromKept = (kept: string, on: string, places: Places) =>
  partsOf(kept, on, places).map(write).join("");

// the same formula as if it stood some rows and columns further, as copying does it.
// `to` is the sheet it lands on
export function shifted(
  kept: string,
  on: string,
  [dr, dc]: readonly [number, number],
  places: Places,
  to = on,
): string {
  const text = partsOf(kept, on, places).map((p) => {
    if (typeof p === "string" || "lost" in p) return write(p);
    const move = (e: End): End | null => {
      const r = e.r === undefined || e.ar ? e.r : e.r + dr;
      const c = e.c === undefined || e.ac ? e.c : e.c + dc;
      return (r ?? 0) < 0 || (c ?? 0) < 0 || (r ?? 0) >= ROWS || (c ?? 0) >= COLS
        ? null
        : { ...e, ...(r !== undefined && { r }), ...(c !== undefined && { c }) };
    };
    const a = move(p.ref.a);
    const b = p.ref.b && move(p.ref.b);
    if (!a || b === null) return "#REF!";
    return refName({ ...p.ref, a, ...(b && { b }) });
  });
  return toKept(text.join(""), to, places);
}
