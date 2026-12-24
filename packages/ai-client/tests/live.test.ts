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

test("a delete stops the stream and takes back what was drawn", () => {
  const engine = new Engine();
  const page = engine.addPage(500, 500);
  const live = liveBatch(engine, page);
  const f = { ...frame, parentId: page };
  live.push({ ops: [f, f] });
  expect(engine.store.childIds(page)).toHaveLength(1);
  live.push({ ops: [f, f, { op: "delete", id: "x" }] });
  expect(engine.store.childIds(page)).toHaveLength(0);
});

test("a small addition ends up selected, one more piece of a whole design does not", () => {
  const engine = new Engine();
  const page = engine.addPage(500, 500);
  const batch = { label: "Card", ops: [{ ...frame, parentId: page }] };
  const r = liveBatch(engine, page).finish(batch) as { ids: Record<string, string> };
  expect(engine.selection).toEqual([r.ids.tmp_f]);
  liveBatch(engine, page, { mine: new Set(["a", "b", "c"]) }).finish(batch);
  expect(engine.selection).toEqual([]);
});
