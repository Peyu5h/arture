import { expect, it } from "vitest";
import { shaded, TransitionType } from "../../src";
import { cutsOf, TRANSITIONS, writeTransition } from "../../src/library";
import { project } from "../model/fixture";

it("offers every kind there is, each once per direction", () => {
  expect(new Set(TRANSITIONS.map((t) => t.type))).toEqual(new Set(TransitionType.options));
  expect(new Set(TRANSITIONS.map((t) => `${t.type} ${t.from}`)).size).toBe(TRANSITIONS.length);
});

it("goes on every cut in one step", () => {
  const { tl, run, add } = project();
  const [, b, c] = [0, 60, 120].map((start) => add({ start, dur: 60 }));
  add({ start: 200, dur: 30 });
  const cuts = cutsOf(tl, "video-1");
  expect(cuts.map((x) => x.id)).toEqual([b, c]);
  const { type, from } = TRANSITIONS.find((t) => t.name === "Push up")!;
  run(...writeTransition(cuts, { type, dur: 15, ...(from && { from }) }));
  const now = () => cutsOf(tl).map((x) => ("transition" in x ? x.transition : undefined));
  expect(now()).toEqual(Array(2).fill({ type: "push", dur: 15, from: "down" }));
  tl.history.undo();
  expect(now()).toEqual([undefined, undefined]);
});

it("needs the effects only for the ones made of them", () => {
  expect(TRANSITIONS.filter((t) => shaded(t.type)).every((t) => t.group === "Effect")).toBe(true);
  expect(TRANSITIONS.filter((t) => t.group === "Effect").every((t) => shaded(t.type))).toBe(true);
  expect(shaded(undefined)).toBe(false);
});
