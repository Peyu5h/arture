import { FACES, ONE_WEIGHT } from "@arture/ai-client";
import { expect, it } from "vitest";
import { CANVAS_FACES } from "../../src/lib/canvas-fonts";
import { CATALOGUE } from "../../src/lib/font-catalogue";

it("every font the agent is offered can be drawn", () => {
  const drawable = new Set([...CATALOGUE, ...CANVAS_FACES].map((f) => f.family));
  expect(FACES.map((f) => f.family).filter((f) => !drawable.has(f))).toEqual([]);
});

it("the agent is offered every latin family there is", () => {
  const offered = new Set<string>(FACES.map((f) => f.family));
  const latin = CATALOGUE.filter((f) => f.cat !== "World").map((f) => f.family);
  expect(latin.filter((f) => !offered.has(f))).toEqual([]);
});

it("faces marked as one weight are exactly those that have one", () => {
  const latin = CATALOGUE.filter((f) => f.cat !== "World").flatMap((f) =>
    f.faces.map(([, weight]) => ({ family: f.family, weight })),
  );
  const all = [...latin, ...CANVAS_FACES];
  const more = new Set(all.filter((f) => f.weight !== "400").map((f) => f.family));
  const single = all.map((f) => f.family).filter((f) => !more.has(f));
  expect(new Set(single)).toEqual(ONE_WEIGHT);
});
