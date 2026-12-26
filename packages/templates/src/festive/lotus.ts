import { type Ink, oval, put, times } from "@arture/assets/pen";
import type { Card } from "./card";
import { petal } from "./ornament";

// an open lotus seen from the side, back petals first
export function lotus(c: Card, x: number, y: number, k: number, tones: readonly string[]) {
  const leaf = (len: number, w: number, turns: number[]): Ink =>
    turns.flatMap((turn) => put(petal(len, w, 0.7, 0.5), { x, y, turn, size: k }));
  const row = (n: number, spread: number) => times(n, (i) => -spread + (2 * spread * i) / (n - 1));
  c.group("Lotus", () => {
    c.draw("Back petals", leaf(150, 62, row(6, 62)), tones[0]!);
    c.draw("Side petals", leaf(158, 66, row(5, 86)), tones[1]!);
    c.draw("Middle petals", leaf(132, 62, row(4, 44)), tones[2]!);
    c.draw("Front petals", leaf(104, 60, row(3, 66)), tones[3]!);
    c.draw("Front petal", leaf(112, 64, [0]), tones[2]!);
    c.draw("Petal lines", leaf(74, 5, [...row(3, 66), 0]), tones[1]!);
  });
}

// lily pads and their light, lying on the water
export function pads(
  c: Card,
  at: readonly (readonly [number, number, number])[],
  tone: string,
  light: string,
) {
  c.draw(
    "Lily pads",
    at.flatMap(([x, y, r]) => oval(x, y, r, r * 0.26)),
    tone,
  );
  c.draw(
    "Pad light",
    at.flatMap(([x, y, r]) => oval(x - r * 0.12, y - r * 0.05, r * 0.72, r * 0.14)),
    light,
  );
}
