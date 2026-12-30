import type { Line } from "./lines";
import type { Said } from "./strings";

export type Point = { x: number; y: number };
// a part of a line, from one letter to another
export type Reach = { line: Line; from: number; to: number };

// how far letters stand above and below their baseline, as a share of the size
const [ABOVE, BELOW] = [0.8, 0.22];
const radians = (degrees: number) => (degrees * Math.PI) / 180;

function turned({ x, y }: Point, angle: number): Point {
  const a = radians(angle);
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

// a point as the line sees it: how far along it, and how far under its baseline
export function onLine(line: Line, p: Point): Point {
  return turned({ x: p.x - line.x, y: p.y - line.y }, -line.angle);
}
const offLine = (line: Line, p: Point): Point => {
  const t = turned(p, line.angle);
  return { x: t.x + line.x, y: t.y + line.y };
};

// where each letter of the text of a line begins, and where the last one ends. a space that was
// put between two strings fills the gap between them
export function stops(line: Line): number[] {
  const out: number[] = [];
  let at = 0;
  let end = 0;
  const string = (s: Said) => {
    const start = onLine(line, s).x;
    while (at < line.text.length && !line.text.startsWith(s.text, at)) {
      out.push(end);
      at++;
    }
    for (let i = 0; i < s.text.length; i++) out.push(start + (i ? s.ends[i - 1]! : 0));
    at += s.text.length;
    end = start + s.w;
  };
  line.strings.forEach(string);
  out.push(end);
  return out;
}

function distance(line: Line, p: Point) {
  const { x, y } = onLine(line, p);
  const dx = Math.max(-x, 0, x - line.w);
  const dy = Math.max(-line.size * ABOVE - y, 0, y - line.size * BELOW);
  return Math.hypot(dx, dy);
}

// the line at a point, or null when none is close enough
export function lineAt(lines: readonly Line[], p: Point, within = 0): Line | null {
  let best: Line | null = null;
  let least = within;
  for (const line of lines) {
    const d = distance(line, p);
    if (d <= least && (!best || d < least)) [best, least] = [line, d];
  }
  return best;
}

type Place = { n: number; letter: number };
function place(lines: readonly Line[], p: Point): Place | null {
  const line = lineAt(lines, p, Number.POSITIVE_INFINITY);
  if (!line) return null;
  const { x } = onLine(line, p);
  const at = stops(line);
  const letter = at.findIndex((s, i) => x < (s + (at[i + 1] ?? s)) / 2);
  return { n: lines.indexOf(line), letter: letter < 0 ? line.text.length : letter };
}

// what is read between two points, line by line
export function between(lines: readonly Line[], a: Point, b: Point): Reach[] {
  const [one, two] = [place(lines, a), place(lines, b)];
  if (!one || !two) return [];
  const forward = one.n < two.n || (one.n === two.n && one.letter <= two.letter);
  const [from, to] = forward ? [one, two] : [two, one];
  return lines
    .slice(from.n, to.n + 1)
    .map((line, i, all) => ({
      line,
      from: i ? 0 : from.letter,
      to: i === all.length - 1 ? to.letter : line.text.length,
    }))
    .filter((r) => r.to > r.from);
}

export const textOf = (reach: readonly Reach[]) =>
  reach.map(({ line, from, to }) => line.text.slice(from, to)).join("\n");

// the word at a point
export function wordAt(lines: readonly Line[], p: Point): Reach[] {
  const line = lineAt(lines, p);
  const at = line && place([line], p);
  if (!line || !at) return [];
  const isWord = (i: number) => /[\p{L}\p{N}\p{M}'’-]/u.test(line.text[i] ?? "");
  let from = Math.min(at.letter, line.text.length - 1);
  if (!isWord(from) && isWord(from - 1)) from--;
  let to = from + 1;
  if (isWord(from)) {
    while (isWord(from - 1)) from--;
    while (isWord(to)) to++;
  }
  return [{ line, from, to }];
}

// the four corners of a part of a line, clockwise. above and below are shares of the size
export function corners({ line, from, to }: Reach, above = ABOVE, below = BELOW): Point[] {
  const at = stops(line);
  const [left, right] = [at[from]!, at[to]!];
  const [top, bottom] = [-line.size * above, line.size * below];
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ].map((p) => offLine(line, p));
}
