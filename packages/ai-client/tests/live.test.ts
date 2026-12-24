import { Engine, layoutText } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { expect, test } from "vitest";
import { liveBatch } from "../src/live";

const frame = { op: "create", id: "tmp_f", type: "frame", parentId: "", props: { w: 100, h: 100 } };
const inside = { op: "create", id: "tmp_t", type: "rect", parentId: "tmp_f", props: { w: 10 } };

test("streamed ops land as they complete and undo as one step", () => {
  const engine = new Engine();
  const page = engine.addPage(500, 500);
  const before = engine.store.childIds(page).length;
  const live = liveBatch(engine, page);
  const f = { ...frame, parentId: page };
  live.push({ ops: [f] });
  expect(engine.store.childIds(page).length).toBe(before);
  // the frame is complete once a second op starts; the child refers to it by tmp id later
  live.push({ ops: [f, { op: "create" }] });
  expect(engine.store.childIds(page).length).toBe(before + 1);
  const r = live.finish({ label: "Card", ops: [f, inside] });
  expect(r).toMatchObject({ ok: true, applied: 2 });
  const fid = (r as { ids: Record<string, string> }).ids.tmp_f!;
  expect(engine.store.childIds(fid)).toHaveLength(1);
  engine.history.undo();
  expect(engine.store.childIds(page).length).toBe(before);
});

test("deleting several layers stops the stream and takes back what was drawn", () => {
  const engine = new Engine();
  const page = engine.addPage(500, 500);
  const live = liveBatch(engine, page);
  const f = { ...frame, parentId: page };
  live.push({ ops: [f, f] });
  expect(engine.store.childIds(page)).toHaveLength(1);
  live.push({ ops: [f, f, { op: "delete", id: "x" }, { op: "delete", id: "y" }] });
  expect(engine.store.childIds(page)).toHaveLength(0);
});

// letters are as wide as the face that is loaded says
const face = { wide: 0.5 };
const measure = {
  font: "",
  letterSpacing: "0px",
  measureText: (s: string) => ({
    width: s.length * Number.parseFloat(/([\d.]+)px/.exec(measure.font)![1]!) * face.wide,
  }),
} as unknown as CanvasRenderingContext2D;

test("a line fitted while its typeface was loading is fitted again at the end", () => {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const line = {
    op: "create",
    id: "tmp_t",
    type: "text",
    parentId: page,
    props: { text: "NOISE", font: "Anton", weight: 800, w: 900, h: 900, fit: true },
  };
  face.wide = 1;
  const live = liveBatch(engine, page, { measure });
  live.push({ ops: [line, {}] });
  face.wide = 0.5;
  const r = live.finish({ label: "Headline", ops: [line] }) as {
    ids: Record<string, string>;
    texts: Record<string, { w: number }>;
  };
  const id = r.ids.tmp_t!;
  expect(r.texts[id]!.w).toBeGreaterThan(890);
  // and a face with one weight is never smeared into bold
  expect(engine.store.get(id)).toMatchObject({ runs: [{ weight: 400 }] });
});

test("lining up waits for the whole batch, and reports the lines it moved", () => {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const line = {
    op: "create",
    id: "tmp_t",
    type: "text",
    parentId: page,
    props: { text: "NOISE", font: "Anton", w: 400, h: 100, size: 40 },
  };
  const ops = [line, { op: "align", ids: ["tmp_t"], x: "right", margin: 60 }, { op: "delete" }];
  const live = liveBatch(engine, page, { measure });
  live.push({ ops });
  expect(engine.store.get(live.ids.tmp_t!)).toMatchObject({ x: 0 });
  const r = live.finish({ label: "Headline", ops: ops.slice(0, 2) }) as { ok: boolean };
  expect(r.ok).toBe(true);
  expect(engine.store.get(live.ids.tmp_t!)).toMatchObject({ x: 540, align: "right" });
  // and a later batch may still use the name
  const next = { op: "align", id: "tmp_t", x: "left" };
  expect(liveBatch(engine, page).finish({ label: "Left", ops: [next] })).toMatchObject({
    ok: true,
  });
  expect(engine.store.get(live.ids.tmp_t!)).toMatchObject({ x: 0 });
});

test("words round a badge share one ring, their boxes follow the letters, and it is one undo", () => {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const half = (id: string, text: string, curve: number) => ({
    op: "create",
    id,
    type: "text",
    parentId: page,
    props: { text, curve, x: 100, y: 100, w: 800, h: 800, fit: true },
  });
  const ops = [half("tmp_a", "NORTH", 120), half("tmp_b", "SHORE", -120)];
  const live = liveBatch(engine, page, { measure });
  live.push({ ops: [...ops, {}] });
  const r = live.finish({ label: "Badge", ops }) as {
    ids: Record<string, string>;
    errors: unknown[];
  };
  expect(r.errors).toEqual([]);
  const at = (id: string) => engine.store.get(r.ids[id]!) as NodeOf<"text">;
  const [a, b] = [at("tmp_a"), at("tmp_b")];
  // as big as the square allows, and equal words come out equally big
  for (const n of [a, b]) expect(layoutText(measure, n).across).toBeCloseTo(800, -1);
  expect(a.runs[0]!.size).toBeCloseTo(b.runs[0]!.size);
  expect(a.y).toBeCloseTo(100, 0);
  expect(b.y + b.h).toBeCloseTo(900, 0);
  expect(a.x + a.w / 2).toBeCloseTo(500, 0);
  expect(a.h).toBeLessThan(500);

  // straight again takes one straight line, where the arc was
  const flat = [{ op: "update", id: a.id, props: { curve: 0 } }];
  liveBatch(engine, page, { measure }).finish({ label: "Flat", ops: flat });
  expect(at("tmp_a")).not.toHaveProperty("curve");
  expect(layoutText(measure, at("tmp_a")).lines).toHaveLength(1);
  expect(at("tmp_a").w).toBe(Math.ceil(layoutText(measure, at("tmp_a")).width));
  engine.history.undo();
  expect(at("tmp_a")).toMatchObject({ curve: 120, x: a.x, y: a.y, w: a.w, h: a.h });
  engine.history.undo();
  expect(engine.store.childIds(page)).toHaveLength(0);
});
