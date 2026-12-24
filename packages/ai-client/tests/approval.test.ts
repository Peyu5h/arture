import { expect, test } from "vitest";
import { needsApproval } from "../src/approval";

const upd = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ op: "update", id: `n${i}`, props: { x: i } }));

test("deletes and bulk batches wait for the user; small edits do not", () => {
  expect(needsApproval("apply_ops", { label: "Move", ops: upd(3) })).toBeNull();
  expect(needsApproval("apply_ops", { label: "Tidy", ops: upd(30) })).toBeNull();
  expect(needsApproval("apply_ops", { label: "Tidy", ops: upd(31) })).toEqual({
    deletes: 0,
    total: 31,
  });
  const gone = ["a", "b"].map((id) => ({ op: "delete", id }));
  expect(needsApproval("apply_ops", { label: "Drop", ops: gone.slice(1) })).toBeNull();
  expect(needsApproval("apply_ops", { label: "Clear", ops: gone })).toEqual({
    deletes: 2,
    total: 2,
  });
  const own = new Set(["a", "b", ...upd(40).map((o) => o.id)]);
  const redo = { label: "Redo", ops: [...gone, ...upd(40)] };
  expect(needsApproval("apply_ops", redo, own)).toBeNull();
  const made = Array.from({ length: 45 }, (_, i) => ({
    op: "create",
    id: `tmp_${i}`,
    type: "rect",
    parentId: "p",
  }));
  expect(needsApproval("apply_ops", { label: "Build", ops: made })).toBeNull();
  const line = (ids: string[]) => ({ op: "align", ids, x: "left" });
  const bulk = { label: "Line up", ops: [...upd(30), line(["a", "n99"])] };
  expect(needsApproval("apply_ops", bulk)).toMatchObject({ total: 31 });
  expect(needsApproval("apply_ops", bulk, new Set(["a", "n99"]))).toBeNull();
  expect(needsApproval("read_doc", {})).toBeNull();
  expect(needsApproval("apply_ops", { nope: true })).toBeNull();
});
