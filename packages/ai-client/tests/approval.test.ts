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
  expect(needsApproval("read_doc", {})).toBeNull();
  expect(needsApproval("apply_ops", { nope: true })).toBeNull();
});
