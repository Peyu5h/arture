import { expect, test } from "vitest";
import * as Y from "yjs";
import { bringBack, clockOf, read } from "@/components/history/restore";
import { outdated, type Version } from "@/lib/versions";

test("a file says again what it said, and undo takes that back", () => {
  const doc = new Y.Doc();
  const root = doc.getMap<unknown>("root");
  const rows = doc.getArray<number>("rows");
  const kept = new Y.Map<unknown>([["w", 1]]);
  root.set("kept", kept);
  root.set("size", new Y.Map([["w", 10]]));
  rows.push([1, 2]);
  const was = read(Y.encodeStateAsUpdate(doc));
  const clock = clockOf(doc);

  const steps = new Y.UndoManager([root, rows], { trackedOrigins: new Set(["me"]) });
  root.set("late", true);
  (root.get("size") as Y.Map<number>).set("w", 20);
  rows.insert(1, [9]);
  expect(clockOf(doc)).toBeGreaterThan(clock);

  bringBack(doc, was, "me");
  expect(root.toJSON()).toEqual({ kept: { w: 1 }, size: { w: 10 } });
  expect(rows.toJSON()).toEqual([1, 2]);
  expect(root.get("kept")).toBe(kept);
  steps.undo();
  expect(root.toJSON()).toEqual({ kept: { w: 1 }, size: { w: 20 }, late: true });
  expect(rows.toJSON()).toEqual([1, 9, 2]);
});

test("old versions thin out to one a day, and named ones stay", () => {
  const now = new Date(2026, 5, 20, 18).getTime();
  const hour = 3_600_000;
  const v = (hours: number, name?: string): Version => ({
    file: "a",
    at: now - hours * hour,
    clock: 1,
    ...(name && { name }),
  });
  const list = [v(0), v(1), v(50), v(51), v(52, "Sent"), v(24 * 40), v(24 * 41, "First")];
  expect(outdated(list, now)).toEqual([v(51), v(24 * 40)]);
});
