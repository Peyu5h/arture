import type { NodeOf, TextRun } from "@arture/schema";
import type { Box } from "../ground";

type Text = NodeOf<"text">;
// a letter measured on a straight line: where it starts on it and how wide it is
export interface Letter {
  text: string;
  run: TextRun;
  x: number;
  w: number;
}
// how a letter stands once the line is bent: its baseline starts at x, y and is turned (radians)
export interface Placed extends Letter {
  y: number;
  turn: number;
}

// words with line breaks stay straight, whatever they are asked to do
export function isBent(n: Text) {
  const said = n.runs.map((r) => r.text).join("");
  return !!n.curve && !!said && !said.includes("\n");
}

// the upright box round a letter as it stands, from `up` above its baseline to `down` below it
export function boxOf(p: Letter & { y?: number; turn?: number }, up: number, down: number): Box {
  const { x, y = 0, w, turn = 0 } = p;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const corners = [0, w].flatMap((u) => [-up, down].map((v) => [u, v] as const));
  const xs = corners.map(([u, v]) => x + u * cos - v * sin);
  const ys = corners.map(([u, v]) => y + u * sin + v * cos);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { x: left, y: top, w: Math.max(...xs) - left, h: Math.max(...ys) - top };
}

// lays letters of a straight line `width` long on `curve` degrees of a circle. they keep their
// room on the inside of the ring, where they would crowd, so words over the top and under the
// bottom of one circle fill the same ring. x counts from the middle of the circle, y from the
// top of the bent words
export function bend(
  letters: readonly Letter[],
  {
    width,
    curve,
    cap,
    height,
  }: {
    width: number;
    curve: number;
    // of the capitals, and of the line they stand in the middle of
    cap: number;
    height: number;
  },
) {
  const side = Math.sign(curve);
  // a full circle keeps a word's space between the last letter and the first
  const least = Math.max(cap / 2, (width + cap * 0.4) / (2 * Math.PI));
  const inner = Math.max(width / Math.abs((curve * Math.PI) / 180), least);
  const base = side > 0 ? inner : inner + cap;
  const pad = Math.max(0, (height - cap) / 2);
  const around = letters.map((l) => {
    const turn = (side * (l.x + l.w / 2 - width / 2)) / inner;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return {
      ...l,
      x: side * base * sin - (l.w / 2) * cos,
      y: -side * base * cos - (l.w / 2) * sin,
      turn,
    };
  });
  const boxes = around.map((p) => boxOf(p, cap + pad, pad));
  // the outside of the ring, which the letter in the middle of the line touches
  const out = inner + cap + pad;
  const top = side > 0 ? -out : Math.min(...boxes.map((b) => b.y));
  const bottom = side > 0 ? Math.max(...boxes.map((b) => b.y + b.h)) : out;
  return {
    letters: around.map((p): Placed => ({ ...p, y: p.y - top })),
    width: 2 * Math.max(...boxes.map((b) => Math.max(-b.x, b.x + b.w))),
    height: bottom - top,
    across: 2 * out,
  };
}
