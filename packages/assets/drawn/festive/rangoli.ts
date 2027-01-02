import { type Ink, oval, poly, put, round, times } from "../pen.ts";
import { bloom } from "./flowers.ts";
import { beads, frill, leaf, type Paint, wheel } from "./leaf.ts";

const at = { x: 500, y: 500 };
const disc = (r: number) => oval(500, 500, r);

// floor patterns of coloured powder, 1000 square, each built ring by ring from the outside
export const petals = (
  [a, b, c, d, e]: string[] = ["#d81e5b", "#ff9f1c", "#fff1d0", "#0f7173", "#2a0d3a"],
): Paint => [
  [a!, wheel(24, leaf(120, 92, 0.75), { ...at, r: 376 })],
  [b!, wheel(24, leaf(84, 52, 0.7), { ...at, r: 380, from: 7.5 })],
  [e!, frill(24, 378, 500, 500)],
  [b!, wheel(16, leaf(170, 110, 0.7), { ...at, r: 200 })],
  [c!, wheel(16, leaf(118, 60, 0.7), { ...at, r: 212 })],
  [a!, wheel(16, leaf(70, 20, 0.8), { ...at, r: 220 })],
  [d!, frill(20, 206, 500, 500)],
  [c!, wheel(10, leaf(112, 78, 0.55), { ...at, r: 84 })],
  [a!, wheel(10, leaf(66, 34, 0.6), { ...at, r: 88 })],
  [b!, disc(78)],
  [e!, bloom(500, 500, 46, 8)],
  [c!, [...beads(20, 352, 9, at), ...beads(24, 236, 6, at)]],
];
export const star = (
  [a, b, c, d]: string[] = ["#14505c", "#e4572e", "#ffe9c2", "#f4b942"],
): Paint => {
  const square = (r: number, turn: number): Ink =>
    put(poly([-r, -r], [r, -r], [r, r], [-r, r]), { ...at, turn });
  return [
    [a!, wheel(16, leaf(130, 100, 0.9), { ...at, r: 360 })],
    [d!, beads(16, 420, 12, { ...at, from: 11.25 })],
    [b!, [...square(290, 0), ...square(290, 45)]],
    [c!, [...square(246, 0), ...square(246, 45)]],
    [a!, [...square(210, 0), ...square(210, 45)]],
    [d!, wheel(8, leaf(150, 96, 0.8), { ...at, r: 106 })],
    [b!, wheel(8, leaf(96, 46, 0.8), { ...at, r: 116 })],
    [c!, bloom(500, 500, 112, 16)],
    [b!, wheel(8, leaf(74, 42, 0.7), { ...at, r: 18 })],
    [d!, disc(26)],
  ];
};
// dots joined by one endless line, as it is drawn with rice flour at the door
export const kolam = ([line, dot]: string[] = ["#ffffff", "#ffb13b"]): Paint => {
  const loop = (r: number, w: number): Ink => {
    const ring = (k: number) =>
      round(
        times(
          16,
          (i) =>
            [
              0 + Math.sin((i / 16) * 2 * Math.PI) * k * 0.52,
              -r + Math.cos((i / 16) * 2 * Math.PI) * k,
            ] as const,
        ),
        6,
      );
    return [...ring(r * 0.52), ...ring(r * 0.52 - w).map((o) => hollow(o))];
  };
  return [
    [line!, wheel(8, loop(270, 13), at)],
    [line!, wheel(8, loop(150, 11), { ...at, from: 22.5 })],
    [line!, wheel(16, leaf(64, 30, 0.8), { ...at, r: 428 })],
    [
      dot!,
      [
        ...beads(8, 340, 15, at),
        ...beads(8, 250, 12, { ...at, from: 22.5 }),
        ...beads(8, 130, 11, at),
        ...disc(18),
      ],
    ],
  ];
};
const hollow = (o: Ink[number]): Ink[number] => {
  const ends = [o.at, ...o.to.map((t) => t[2])];
  return { at: ends.at(-1)!, to: o.to.map((t, i) => [t[1], t[0], ends[i]!] as const).reverse() };
};
// flowers laid in rings, as for onam
export const pookalam = (
  [a, b, c, d, e]: string[] = ["#2f7a33", "#fffdf4", "#c81e4a", "#f7a21b", "#5a2a82"],
): Paint => [
  [a!, wheel(48, leaf(74, 44, 0.8), { ...at, r: 424 })],
  [b!, frill(56, 424, 500, 500)],
  [c!, disc(388)],
  [d!, wheel(12, leaf(214, 176, 0.6), { ...at, r: 164 })],
  [b!, wheel(12, leaf(120, 58, 0.8), { ...at, r: 262, from: 15 })],
  [e!, wheel(12, leaf(92, 34, 0.8), { ...at, r: 232 })],
  [b!, frill(36, 176, 500, 500)],
  [c!, wheel(12, leaf(108, 66, 0.6), { ...at, r: 62 })],
  [d!, bloom(500, 500, 74, 12)],
  [e!, disc(26)],
];
