import { readFileSync } from "node:fs";
import { liveBatch } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import { describe, expect, test } from "vitest";
import { readRun } from "@/editor/ask/run";
import { Showcase, type Turn } from "@/editor/ask/showcase/format";
import { SHOWCASES, sameWords } from "@/editor/ask/showcase/index";
import { bind, fits, type Names, played } from "@/editor/ask/showcase/play";

const turn = (ops: object[]): Turn => ({
  label: "t",
  prompt: "t",
  reply: "Done.",
  steps: [{ tool: "apply_ops", input: { label: "Draw", ops } }],
});
function draw(engine: Engine, page: string, t: Turn, names: Names) {
  for (const s of t.steps) {
    if (s.tool !== "apply_ops") continue;
    const r = liveBatch(engine, page).finish(bind(s.input, names));
    if (!("ids" in r)) throw new Error(r.error);
    expect(r.errors).toEqual([]);
    Object.assign(names, r.ids);
  }
}

test("a step finds the layers of earlier turns, and its own come first", () => {
  const names = { page: "p1", tmp_a: "real_a" };
  const ops = [
    { op: "update", id: "tmp_a", props: { text: "page" } },
    { op: "create", id: "tmp_b", type: "page", at: { after: "page" } },
    { op: "align", ids: ["tmp_a", "tmp_b"], to: "page" },
  ];
  expect(bind({ label: "page", ops }, names)).toEqual({
    label: "page",
    ops: [
      { op: "update", id: "real_a", props: { text: "page" } },
      { op: "create", id: "tmp_b", type: "page", at: { after: "p1" } },
      { op: "align", ids: ["real_a", "tmp_b"], to: "p1" },
    ],
  });
  const again = { ops: [{ op: "create", id: "tmp_a", type: "rect", parentId: "page" }] };
  expect(bind(again, names)).toEqual({ ops: [{ ...again.ops[0], parentId: "p1" }] });
});

test("a turn no longer fits once a layer it changes is gone", () => {
  const engine = new Engine();
  const page = engine.addPage(100, 100);
  const names: Names = { page };
  const box = { x: 0, y: 0, w: 10, h: 10 };
  draw(
    engine,
    page,
    turn([{ op: "create", id: "tmp_a", type: "rect", parentId: "page", props: box }]),
    names,
  );
  const next = turn([{ op: "update", id: "tmp_a", props: { x: 5 } }]);
  expect(fits(engine, next, names)).toBe(true);
  liveBatch(engine, page).finish({ label: "d", ops: [{ op: "delete", id: names.tmp_a }] });
  expect(fits(engine, next, names)).toBe(false);
});

describe.each(SHOWCASES)("$id", (entry) => {
  test("is complete, and every change to it lands in any order", async () => {
    const s = Showcase.parse((await entry.load()).default);
    expect([s.id, s.title, s.note]).toEqual([entry.id, entry.title, entry.note]);
    expect(sameWords(s.start.prompt, entry.prompt)).toBe(true);
    for (const src of [`/showcase/${s.id}.webp`, ...pictures(s)])
      expect(isWebp(readFileSync(`public${src}`)), src).toBe(true);
    for (const order of [
      [0, 1, 2],
      [2, 1, 0],
      [1, 2, 0],
    ]) {
      const engine = new Engine();
      const page = engine.addPage(1080, 1080);
      const names: Names = { page };
      draw(engine, page, s.start, names);
      for (const t of order.map((i) => s.next[i]!)) {
        expect(fits(engine, t, names)).toBe(true);
        draw(engine, page, t, names);
      }
      expect(readRun(played(s.start, names, "x"), false)?.changed).toBe(true);
    }
  });
});

const pictures = (s: Showcase) =>
  JSON.stringify(s)
    .match(/"\/showcase\/[^"]+"/g)
    ?.map((x) => x.slice(1, -1)) ?? [];
const isWebp = (b: Buffer) =>
  b.length > 1000 && b.length < 1_000_000 && b.toString("latin1", 8, 12) === "WEBP";
