import type { ReadLine } from ".";
import { DATES, kindOf } from "./words";

// a piece of text on a page, from the bottom left corner as pdf files count
export type Bit = { text: string; x: number; y: number; w: number; size: number };

type Row = { bits: Bit[]; y: number; size: number };
function rowsOf(bits: readonly Bit[]): Row[] {
  const rows: Row[] = [];
  for (const b of [...bits].sort((p, q) => q.y - p.y || p.x - q.x)) {
    const last = rows.at(-1);
    // a space on its own has no height
    const size = Math.min(last?.size ?? 0, b.size || last?.size || 0);
    if (last && Math.abs(last.y - b.y) < size * 0.45) last.bits.push(b);
    else rows.push({ bits: [b], y: b.y, size: b.size });
  }
  for (const r of rows) r.bits.sort((p, q) => p.x - q.x);
  return rows;
}
function textOf({ bits }: Row): string {
  let end = bits[0]?.x ?? 0;
  return bits
    .map((b) => {
      const gap = b.x - end;
      end = b.x + b.w;
      const far = gap > b.size * 1.6 && b.size > 0;
      return `${far ? " | " : gap > b.size * 0.18 ? " " : ""}${b.text}`;
    })
    .join("")
    .replace(/ {2,}/g, " ")
    .replace(/^ \| /, "")
    .replace(/^(.) \| /, "$1 ");
}

// what stands together in a row
function runs({ bits }: Row): Bit[] {
  const out: Bit[] = [];
  for (const b of bits) {
    const last = out.at(-1);
    if (last && b.x - last.x - last.w < b.size) {
      last.text += b.text;
      last.w = b.x + b.w - last.x;
    } else out.push({ ...b });
  }
  return out;
}

// where one column ends and the next begins, or null for a page with one.
// dates along the right edge are not a column
function gutter(bits: readonly Bit[]): number | null {
  const words = rowsOf(bits).flatMap(runs);
  const left = Math.min(...words.map((b) => b.x));
  const right = Math.max(...words.map((b) => b.x + b.w));
  const wide = right - left;
  let best: { x: number; crossed: number } | null = null;
  for (let x = left + wide * 0.2; x < left + wide * 0.8; x += 3) {
    const crossed = words.filter((b) => b.x < x + 5 && b.x + b.w > x - 5).length;
    if (!best || crossed < best.crossed) best = { x, crossed };
  }
  if (!best || best.crossed > words.length * 0.08) return null;
  const { x } = best;
  const sides = [words.filter((b) => b.x + b.w / 2 < x), words.filter((b) => b.x + b.w / 2 >= x)];
  const sizes = words.map((b) => b.size).sort((a, b) => a - b);
  const usual = sizes[sizes.length >> 1]!;
  // neither large words, nor titles in the margin, nor dates make a column
  const own = (side: Bit[]) =>
    rowsOf(side)
      .filter((r) => r.size < usual * 1.12)
      .map(textOf)
      .filter((t) => !kindOf(t) && t.replace(DATES, "").trim().length > 3);
  const total = words.reduce((n, b) => n + b.text.length, 0);
  const isColumn = (side: Bit[]) => {
    const lines = own(side);
    return lines.length > 1 && lines.join("").length > total * 0.04;
  };
  return sides.every(isColumn) ? x : null;
}

// the lines of a page as a person reads them: across the top, then each column down
export function linesOf(bits: readonly Bit[]): ReadLine[] {
  const words = bits.filter((b) => b.text.trim());
  if (!words.length) return [];
  // some files have a wide blank where others have nothing
  const body = bits.filter((b) => b.text.trim() || (b.text && b.w < 12));
  const x = gutter(words);
  const columns = x === null ? [body] : split(body, x);
  const sizes = words.map((b) => b.size).sort((a, b) => a - b);
  const usual = sizes[sizes.length >> 1]!;
  return columns.flatMap((c) =>
    rowsOf(c).flatMap((r) => {
      const size = Math.max(...r.bits.map((b) => b.size));
      const line = { text: textOf(r), ...(size > usual * 1.12 && { big: true }) };
      // a title in the margin, beside the first line of its part
      const [first, ...more] = line.text.split(" | ");
      return more.length && kindOf(first!)
        ? [{ text: first! }, { text: more.join(" | ") }]
        : [line];
    }),
  );
}
function split(bits: readonly Bit[], x: number): Bit[][] {
  const crossing = bits.filter((b) => b.x < x && b.x + b.w > x);
  // what runs over both, such as a name, stands on top of them
  const low = Math.min(...crossing.map((b) => b.y), Number.POSITIVE_INFINITY);
  const top = Number.isFinite(low) ? bits.filter((b) => b.y >= low - 1) : [];
  const rest = bits.filter((b) => !top.includes(b));
  const sides = [rest.filter((b) => b.x + b.w / 2 < x), rest.filter((b) => b.x + b.w / 2 >= x)];
  // the wide one holds the name and the jobs
  const wide = (side: Bit[]) =>
    Math.max(...side.map((b) => b.x + b.w)) - Math.min(...side.map((b) => b.x));
  return [top, ...sides.sort((a, b) => wide(b) - wide(a))];
}
