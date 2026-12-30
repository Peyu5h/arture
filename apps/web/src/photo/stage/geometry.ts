import type { Spot } from "@arture/photo";

// every way a box can be pulled: across and down, -1 to 1
export const PULLS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
] as const;
export type Pull = (typeof PULLS)[number];

export const degrees = (from: Spot, to: Spot) =>
  (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
const CURSORS = ["ns-resize", "nesw-resize", "ew-resize", "nwse-resize"];
export const cursorOf = ([u, v]: Pull, turn: number) =>
  CURSORS[(Math.round((degrees({ x: 0, y: 0 }, { x: u, y: v }) + 90 + turn) / 45) + 8000) % 4]!;

// a shape like "16:9" as how wide it is for its height
export function ratioOf(shape: string, size: { w: number; h: number }): number | null {
  if (shape === "free") return null;
  if (shape === "same") return size.w / size.h;
  const [w, h] = shape.split(":").map(Number);
  return w! / h!;
}
