import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { doing, readRun } from "../../src/editor/ask/run";

type Part = UIMessage["parts"][number];
let n = 0;
const tool = (name: string, input: object, output?: object) =>
  ({
    type: `tool-${name}`,
    toolCallId: `c${++n}`,
    state: output ? "output-available" : "input-streaming",
    input,
    ...(output && { output }),
  }) as Part;
const says = { type: "text", text: "Done." } as Part;
const ok = { ok: true };
const plan = tool("show_plan", { title: "Gym poster", steps: ["Photo", "Build", "Check"] }, ok);
const states = (parts: Part[], running = true) =>
  readRun(parts, running)?.phases.map((p) => p.state);

it("a reply without work has no card", () => {
  expect(readRun([tool("read_doc", {}, ok), says], false)).toBeNull();
});

it("one quick edit is a line, not a card", () => {
  const edit = tool("apply_ops", { label: "Smaller heading", ops: [{}] }, { ok: true, applied: 1 });
  expect(readRun([edit, says], false)).toMatchObject({
    small: true,
    title: "Smaller heading",
    changed: true,
  });
});

it("the stepper follows the step the agent says it is on", () => {
  const first = tool("find_photos", { step: 1, query: "boxer" });
  expect(states([plan, first])).toEqual(["active", "next", "next"]);
  expect(readRun([plan, first], true)?.phases[0]?.doing).toBe("Looking for photos of boxer");
  const op = { op: "create" };
  const second = tool("apply_ops", { step: 2, label: "Build", ops: [op, op, op] });
  expect(states([plan, first, second])).toEqual(["done", "active", "next"]);
  expect(readRun([plan, second], true)?.phases[1]?.doing).toBe("Drawing, 2 layers so far");
  // a fix after the check stays on the check
  const look = tool("look", { step: 3 }, ok);
  const fix = tool("apply_ops", { step: 2, label: "Fix", ops: [{}] });
  expect(states([plan, first, look, fix])).toEqual(["done", "done", "active"]);
});

it("without a stated step the kind of work decides", () => {
  const photo = tool("find_photos", {}, ok);
  const draw = tool("apply_ops", { label: "Build", ops: [{}] }, ok);
  expect(states([plan, photo])).toEqual(["active", "next", "next"]);
  expect(states([plan, photo, draw])).toEqual(["done", "active", "next"]);
  expect(states([plan, photo, draw, tool("look", {})])).toEqual(["done", "done", "active"]);
});

it("everything is ticked at the end, but not when it was stopped half way", () => {
  const draw = tool("apply_ops", { step: 2, label: "Build", ops: [{}] }, ok);
  expect(states([plan, draw, says], false)).toEqual(["done", "done", "done"]);
  expect(states([plan, draw], false)).toEqual(["done", "next", "next"]);
});

it("the photo it placed stands out and its last look becomes the picture", () => {
  const found = tool(
    "find_photos",
    { step: 1 },
    { ok: true, photos: [{ id: "a-1" }, { id: "a-2" }], thumbs: ["one", "two"], image: "sheet" },
  );
  const draw = tool("apply_ops", { label: "B", ops: [{ props: { asset: "photo:a-2" } }] }, ok);
  const run = readRun([plan, found, draw, tool("look", {}, { ok: true, image: "page" })], true);
  expect(run?.phases[0]?.photos).toEqual([
    { src: "one", picked: false },
    { src: "two", picked: true },
  ]);
  expect(run?.picture).toBe("page");
});

it("without a plan the card is named after the design, not the last touch-up", () => {
  const add = { op: "create" };
  const draw = tool("apply_ops", { label: "Movie night flyer", ops: [add, add, add] }, ok);
  const fix = tool("apply_ops", { label: "Remove a label", ops: [{ op: "delete" }] }, ok);
  const run = readRun([draw, tool("look", {}, ok), fix, tool("look", {}, ok), says], false);
  expect(run?.title).toBe("Movie night flyer");
});

it("a photo edit counts as a change and says what it did", () => {
  const cut = tool("edit_photo", { id: "p", edit: "cutout" }, ok);
  expect(readRun([cut, says], false)).toMatchObject({
    small: true,
    changed: true,
    title: "Removed the background",
  });
  expect(doing("edit_photo", { id: "p", edit: "erase", what: "the cup" })).toBe("Erasing the cup");
});
