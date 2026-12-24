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
  expect(
    needsApproval("apply_ops", { label: "Clear", ops: [{ op: "delete", id: "a" }, ...upd(1)] }),
  ).toEqual({ deletes: 1, total: 2 });
  const own = new Set(["a", ...upd(40).map((o) => o.id)]);
  const redo = { label: "Redo", ops: [{ op: "delete", id: "a" }, ...upd(40)] };
  expect(needsApproval("apply_ops", redo, own)).toBeNull();
  const made = Array.from({ length: 45 }, (_, i) => ({
    op: "create",
    id: `tmp_${i}`,
    type: "rect",
    parentId: "p",
  }));
  expect(needsApproval("apply_ops", { label: "Build", ops: made })).toBeNull();
  expect(needsApproval("read_doc", {})).toBeNull();
  expect(needsApproval("apply_ops", { nope: true })).toBeNull();
});
