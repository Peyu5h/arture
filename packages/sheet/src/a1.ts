// cells by position, from zero, and the way people write them
export type Cell = { r: number; c: number };
export type Rect = { r0: number; c0: number; r1: number; c1: number };

export const ROWS = 1_048_576;
export const COLS = 16_384;

export function colName(c: number): string {
  let s = "";
  for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26))
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
export function colIndex(name: string): number {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

export const cellName = ({ r, c }: Cell) => colName(c) + (r + 1);
export function rectName(b: Rect): string {
  if (b.r0 === 0 && b.r1 >= ROWS - 1) return `${colName(b.c0)}:${colName(b.c1)}`;
  if (b.c0 === 0 && b.c1 >= COLS - 1) return `${b.r0 + 1}:${b.r1 + 1}`;
  const a = cellName({ r: b.r0, c: b.c0 });
  return b.r0 === b.r1 && b.c0 === b.c1 ? a : `${a}:${cellName({ r: b.r1, c: b.c1 })}`;
}

export const rectOf = (a: Cell, b: Cell = a): Rect => ({
  r0: Math.min(a.r, b.r),
  c0: Math.min(a.c, b.c),
  r1: Math.max(a.r, b.r),
  c1: Math.max(a.c, b.c),
});
export const inside = (b: Rect, r: number, c: number) =>
  r >= b.r0 && r <= b.r1 && c >= b.c0 && c <= b.c1;
export const meet = (a: Rect, b: Rect) =>
  a.r0 <= b.r1 && b.r0 <= a.r1 && a.c0 <= b.c1 && b.c0 <= a.c1;
export const span = (a: Rect, b: Rect): Rect => ({
  r0: Math.min(a.r0, b.r0),
  c0: Math.min(a.c0, b.c0),
  r1: Math.max(a.r1, b.r1),
  c1: Math.max(a.c1, b.c1),
});
export const sameRect = (a: Rect, b: Rect) =>
  a.r0 === b.r0 && a.c0 === b.c0 && a.r1 === b.r1 && a.c1 === b.c1;

// one end of a reference; without a row it is a whole column, without a column a whole row
export type End = { r?: number; c?: number; ar: boolean; ac: boolean };
export type Ref = { sheet?: string; a: End; b?: End };

const END = String.raw`\$?[A-Za-z]{1,3}\$?[1-9]\d{0,6}`;
const REF = new RegExp(
  String.raw`(?:(?:'((?:[^']|'')+)'|([\p{L}_][\p{L}\p{N}_.]*))!)?` +
    String.raw`(${END}(?::${END})?|\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}|\$?[1-9]\d{0,6}:\$?[1-9]\d{0,6})(?![\p{L}\p{N}_(.!])`,
  "uy",
);
const REST: [TokenKind, RegExp][] = [
  ["text", /"(?:[^"]|"")*"?/y],
  ["error", /#(?:REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|NULL!|SPILL!|CALC!|CIRC!|ERROR!)/y],
  ["call", /[\p{L}_][\p{L}\p{N}_.]*(?=\()/uy],
  ["number", /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y],
  ["name", /[\p{L}_][\p{L}\p{N}_.]*/uy],
  ["space", /\s+/y],
  ["sign", /<=|>=|<>|[\s\S]/uy],
];
type TokenKind = "ref" | "text" | "error" | "call" | "number" | "name" | "space" | "sign";
export type Token = { kind: TokenKind; text: string; at: number; ref?: Ref };

function end(s: string): End {
  const m = /^(\$?)([A-Za-z]*)(\$?)(\d*)$/.exec(s)!;
  // in 1:3 the only dollar belongs to the row
  const row = !m[2];
  return {
    ...(m[2] && { c: colIndex(m[2]) }),
    ...(m[4] && { r: Number(m[4]) - 1 }),
    ac: !row && m[1] === "$",
    ar: row ? m[1] === "$" : m[3] === "$",
  };
}

// the parts of a formula, with or without its equals sign; never throws, whatever was typed
export function scan(text: string): Token[] {
  const out: Token[] = [];
  let at = 0;
  while (at < text.length) {
    REF.lastIndex = at;
    const m = REF.exec(text);
    if (m) {
      const [a, b] = m[3]!.split(":").map(end);
      const sheet = m[1]?.replaceAll("''", "'") ?? m[2];
      if (valid(a!) && (!b || valid(b))) {
        const ref: Ref = { ...(sheet !== undefined && { sheet }), a: a!, ...(b && { b }) };
        out.push({ kind: "ref", text: m[0], at, ref });
        at += m[0].length;
        continue;
      }
    }
    for (const [kind, re] of REST) {
      re.lastIndex = at;
      const t = re.exec(text)?.[0];
      if (!t) continue;
      out.push({ kind, text: t, at });
      at += t.length;
      break;
    }
  }
  return out;
}
const valid = (e: End) => (e.c ?? 0) < COLS && (e.r ?? 0) < ROWS;

export const quoted = (sheet: string) =>
  /^[\p{L}_][\p{L}\p{N}_]*$/u.test(sheet) && !/^[A-Za-z]{1,3}\d+$/.test(sheet)
    ? sheet
    : `'${sheet.replaceAll("'", "''")}'`;

const endName = (e: End) =>
  (e.c === undefined ? "" : (e.ac ? "$" : "") + colName(e.c)) +
  (e.r === undefined ? "" : (e.ar ? "$" : "") + (e.r + 1));
export const refName = ({ sheet, a, b }: Ref) =>
  (sheet === undefined ? "" : `${quoted(sheet)}!`) + endName(a) + (b ? `:${endName(b)}` : "");

// the cells a reference covers
export function refRect({ a, b = a }: Ref): Rect {
  const rows = [a.r ?? 0, b.r ?? ROWS - 1];
  const cols = [a.c ?? 0, b.c ?? COLS - 1];
  return {
    r0: Math.min(...rows),
    r1: Math.max(...rows),
    c0: Math.min(...cols),
    c1: Math.max(...cols),
  };
}

// "b3", "B3:D9", "C:C": what somebody types to go there
export function readRef(text: string): Ref | null {
  const [t, more] = scan(text.trim());
  return t?.ref && !more ? t.ref : null;
}
