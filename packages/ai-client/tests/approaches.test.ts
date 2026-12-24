import { expect, test } from "vitest";
import { Direction, houseDirections } from "../src/approaches";

const names = (d: Direction[]) => d.map((x) => x.name);

test("the house has three different directions, and three more for whoever saw those", () => {
  const first = houseDirections();
  const seen = first.map((d) => `${d.name}: ${d.idea}`);
  const more = houseDirections(seen);
  for (const d of [...first, ...more]) expect(Direction.safeParse(d).success).toBe(true);
  expect(new Set(names([...first, ...more])).size).toBe(6);
  for (const set of [first, more]) expect(new Set(set.map((d) => d.hero)).size).toBe(3);
  // and never runs out
  expect(houseDirections([...seen, ...more.map((d) => d.name)])).toHaveLength(3);
});
