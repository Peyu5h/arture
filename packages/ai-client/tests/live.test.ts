import { Engine } from "@arture/engine";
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
