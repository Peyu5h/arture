import type { Ramp } from "../model/ramp";

const points = (...at: [number, number][]): Ramp => at.map(([at, speed]) => ({ at, speed }));

// ways for the speed of a shot to change, each point a part of its length and how fast it is there
export const RAMPS: readonly { name: string; points: Ramp }[] = [
  { name: "Ease in", points: points([0, 0.5], [0.4, 0.6], [1, 3]) },
  { name: "Ease out", points: points([0, 3], [0.6, 0.6], [1, 0.5]) },
  { name: "Hero", points: points([0, 3], [0.3, 3], [0.42, 0.4], [0.68, 0.4], [0.8, 3], [1, 3]) },
  {
    name: "Bullet",
    points: points([0, 5], [0.4, 5], [0.46, 0.25], [0.7, 0.25], [0.76, 4], [1, 4]),
  },
  { name: "Montage", points: points([0, 0.7], [0.2, 4], [0.4, 0.7], [0.6, 4], [0.8, 0.7], [1, 4]) },
  { name: "Jump", points: points([0, 1], [0.4, 1], [0.5, 6], [0.6, 1], [1, 1]) },
];

// a name as it is written in an op
export const curveOf = (r: { name: string }) => r.name.toLowerCase().replace(" ", "-");
export function curveNamed(points: Ramp) {
  const same = (r: { points: Ramp }) =>
    r.points.length === points.length &&
    r.points.every((p, i) => p.at === points[i]!.at && p.speed === points[i]!.speed);
  const ready = RAMPS.find(same);
  return ready ? curveOf(ready) : "drawn by hand";
}
