import { type Ink, type Pt, spin } from "./pen.ts";
import { berries, branch, coin, cutLeaf } from "./plants.ts";

// stems with something growing on them, from one point to another
export const vine = (
  from: Pt,
  to: Pt,
  bend: number,
  every: number,
  size: number,
  bare = 0.1,
): Ink =>
  branch(from, to, bend, {
    pick: () => cutLeaf(),
    every,
    size: (t) => size * (1 - t * 0.45),
    bare,
  });
export const discs = (from: Pt, to: Pt, bend: number, every: number, size: number): Ink =>
  branch(from, to, bend, {
    pick: () => coin(),
    every,
    size: (t) => size * (1 - t * 0.5),
    open: 62,
    thick: 5,
  });
export const twig = (from: Pt, to: Pt, bend: number, every: number, size: number): Ink =>
  branch(from, to, bend, {
    pick: () => berries(3),
    every,
    size: () => size,
    open: 30,
    thick: 4,
    bare: 0.25,
  });

export const arc = (from: number, to: number, r: number): [Pt, Pt, number] => {
  const [a, b] = [spin(from, r, 500, 500), spin(to, r, 500, 500)];
  return [a, b, Math.tan(((to - from) * Math.PI) / 720)];
};
