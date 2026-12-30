import type { Said } from "./strings";

// strings that read as one line, in the order they are read
export type Line = {
  strings: Said[];
  text: string;
  x: number;
  y: number;
  angle: number;
  w: number;
  size: number;
};

const radians = (degrees: number) => (degrees * Math.PI) / 180;

// how far a string starts along a line, and how far off its baseline
function along(from: Said, s: Said) {
  const a = radians(from.angle);
  const [dx, dy] = [s.x - from.x, s.y - from.y];
  return { at: dx * Math.cos(a) + dy * Math.sin(a), off: dy * Math.cos(a) - dx * Math.sin(a) };
}

// a wider gap is another column, a smaller one than a word needs is no space
const COLUMN = 1.1;
const WORD = 0.16;

function belongs(last: Said, s: Said) {
  if (Math.abs(last.angle - s.angle) > 1 || last.hidden !== s.hidden) return false;
  const { at, off } = along(last, s);
  const size = Math.max(last.size, s.size);
  const gap = at - last.w;
  // raised and lowered letters stay with their line
  return Math.abs(off) < size * 0.45 && gap < size * COLUMN && gap > -size * 0.5;
}

function joined(strings: Said[]) {
  return strings.reduce((text, s, i) => {
    const last = strings[i - 1];
    if (!last) return s.text;
    const gap = along(last, s).at - last.w;
    const apart = gap > Math.max(last.size, s.size) * WORD && !/\s$/.test(text);
    return text + (apart && !/^\s/.test(s.text) ? " " : "") + s.text;
  }, "");
}

function lineOf(strings: Said[]): Line {
  const first = strings[0]!;
  const last = strings.at(-1)!;
  // the size most of its letters have
  const main = strings.reduce((a, b) => (b.text.length > a.text.length ? b : a));
  const { x, y, angle } = first;
  const w = along(first, last).at + last.w;
  return { strings, text: joined(strings), x, y, angle, w, size: main.size };
}

export function linesOf(said: readonly Said[]): Line[] {
  const open: Said[][] = [];
  for (const s of said) {
    if (!s.text || !s.size) continue;
    const group = open.findLast((g) => belongs(g.at(-1)!, s));
    if (group) group.push(s);
    else open.push([s]);
  }
  return open.filter((g) => g.some((s) => s.text.trim())).map(lineOf);
}
