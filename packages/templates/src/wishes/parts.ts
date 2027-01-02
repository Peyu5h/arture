import { leaf, wheel } from "@arture/assets/festive";
import { dice, type Ink, oval, times } from "@arture/assets/pen";
import type { Card } from "../festive/card";

// things several posters share
export const HINDI = "Tiro Devanagari Hindi";

export const firework = (c: Card, x: number, y: number, r: number, color: string, n = 18) =>
  c.draw(
    "Firework",
    [
      ...wheel(n, leaf(r * 0.52, r * 0.05, 1), { x, y, r: r * 0.4 }),
      ...wheel(n, oval(0, 0, r * 0.028), { x, y, r: r * 1.02, from: 180 / n }),
      ...wheel(n, oval(0, 0, r * 0.02), { x, y, r: r * 0.3 }),
    ],
    color,
  );
export type Area = [x: number, y: number, w: number, h: number];
// small lights strewn over a part of the page, the same ones every time, none behind the words
export function specks([x, y, w, h]: Area, n: number, size = 4, seed = 7, words: Area[] = []): Ink {
  const d = dice(seed);
  return times(n, () => {
    const [cx, cy, r] = [x + d.next() * w, y + d.next() * h, d.from(1, size)];
    const hidden = words.some(([l, t, ww, wh]) => cx > l && cx < l + ww && cy > t && cy < t + wh);
    return hidden ? [] : oval(cx, cy, r);
  }).flat();
}
// rounds of cut paper lying on one another, the largest first
export function paperRounds(
  c: Card,
  [x, y]: [x: number, y: number],
  rounds: [r: number, petals: number, fill: string][],
) {
  c.group("Paper layers", () => {
    for (const [r, n, fill] of rounds)
      c.draw(
        "Paper",
        [
          ...oval(x, y, r * 1.035),
          ...wheel(n, leaf(r * 0.17, (r * 6.9) / n, 0.5), { x, y, r: r * 0.985 }),
        ],
        fill,
        { shadow: { x: 0, y: -4, blur: 26, color: "#00000038" } },
      );
  });
}
