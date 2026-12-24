import { applyOps, Engine, LOCAL } from "@arture/engine";
import { beforeEach, describe, expect, it } from "vitest";
import { paste } from "../../../src/editor/clipboard";
import { slidesOf, transitionOf } from "../../../src/editor/present/deck";
import * as ops from "../../../src/editor/slides/ops";
import type { Viewport } from "../../../src/editor/viewport";

let engine: Engine;
let vp: Viewport;
let ids: string[];

function open(n: number) {
  const e = new Engine();
  const made = Array.from({ length: n }, (_, i) => {
    const id = e.addPage(1920, 1080, "#112233");
    applyOps(e, {
      label: "t",
      ops: [{ op: "create", id: "tmp_1", type: "text", parentId: id, text: `Slide ${i + 1}` }],
    });
    e.patchNode(id, { notes: `say ${i + 1}` });
    return id;
  });
  const view = {
    engine: e,
    pageId: made[0]!,
    setPage(id: string) {
      view.pageId = id;
    },
    apply: (label: string, list: unknown[], tmp: Record<string, string> = {}) =>
      applyOps(e, { label, ops: list }, { origin: LOCAL, ids: tmp }),
  };
  e.history.manager.clear();
  return [e, view as unknown as Viewport, made] as const;
}
const words = (e: Engine) =>
  slidesOf(e).map((s) => {
    const t = e.store.get(e.store.childIds(s.id)[0]!);
    return t?.type === "text" ? t.runs[0]!.text.replace("Slide ", "") : "";
  });

beforeEach(() => {
  [engine, vp, ids] = open(5) as unknown as [Engine, Viewport, string[]];
});

describe("slides as a set", () => {
  it("moves them together, in one undo step", () => {
    ops.moveSlides(vp, [ids[0]!, ids[2]!], { after: ids[3]! });
    expect(words(engine)).toEqual(["2", "4", "1", "3", "5"]);
    engine.history.undo();
    expect(words(engine)).toEqual(["1", "2", "3", "4", "5"]);
    ops.shiftSlides(vp, [ids[3]!, ids[4]!], -1);
    expect(words(engine)).toEqual(["1", "2", "4", "5", "3"]);
    ops.shiftSlides(vp, [ids[0]!], -1);
    expect(words(engine)).toEqual(["1", "2", "4", "5", "3"]);
  });

  it("duplicates after the last of them", () => {
    ops.duplicateSlides(vp, [ids[0]!, ids[1]!]);
    expect(words(engine)).toEqual(["1", "2", "1", "2", "3", "4", "5"]);
    expect(vp.pageId).toBe(slidesOf(engine)[2]!.id);
    engine.history.undo();
    expect(words(engine)).toHaveLength(5);
  });

  it("deletes them, opens the next one and keeps a last slide", () => {
    vp.setPage(ids[2]!);
    ops.removeSlides(vp, [ids[1]!, ids[2]!]);
    expect(words(engine)).toEqual(["1", "4", "5"]);
    expect(vp.pageId).toBe(ids[3]);
    ops.removeSlides(
      vp,
      slidesOf(engine).map((s) => s.id),
    );
    expect(words(engine)).toEqual(["5"]);
    engine.history.undo();
    expect(words(engine)).toEqual(["1", "4", "5"]);
  });

  it("hides, shows and takes a transition for the whole deck", () => {
    ops.skipSlides(vp, [ids[1]!], true);
    expect(slidesOf(engine)[1]!.skipped).toBe(true);
    ops.skipSlides(vp, [ids[1]!], false);
    expect(slidesOf(engine)[1]).not.toHaveProperty("skipped");
    ops.setTransition(vp, "push");
    expect(slidesOf(engine).every((s) => s.transition === "push")).toBe(true);
    ops.setTransition(vp, "none");
    expect(transitionOf(slidesOf(engine))).toBe("none");
  });
});

it("copies whole slides into another design, notes and all", async () => {
  ops.copySlides(engine, [ids[1]!, ids[3]!]);
  const [other, view, own] = open(2);
  paste(view, other, own[0]!);
  await expect.poll(() => words(other)).toEqual(["1", "2", "4", "2"]);
  expect(slidesOf(other)[1]).toMatchObject({ w: 1920, background: "#112233", notes: "say 2" });
  other.history.undo();
  expect(words(other)).toEqual(["1", "2"]);
});

it("takes a deck of more ops than one batch holds", () => {
  const [big, view, all] = open(70);
  ops.setTransition(view, "fade");
  expect(slidesOf(big).every((s) => s.transition === "fade")).toBe(true);
  big.history.undo();
  expect(slidesOf(big).some((s) => s.transition)).toBe(false);
  ops.copySlides(big, [...all]);
  ops.duplicateSlides(view, [...all]);
  expect(slidesOf(big)).toHaveLength(140);
});
