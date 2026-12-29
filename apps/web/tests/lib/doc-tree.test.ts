import { beforeEach, describe, expect, test, vi } from "vitest";
import { type Branch, canHold, pathTo, treeOf } from "@/lib/doc-tree";
import type { LocalDoc } from "@/lib/local-docs";

const doc = (id: string, parent?: string, kind: LocalDoc["kind"] = "doc") =>
  ({ id, title: id, w: 1, h: 1, updatedAt: 0, starred: false, kind, parent }) as LocalDoc;
const shape = (all: Branch[]): unknown[] =>
  all.map((b) => (b.pages.length ? [b.doc.id, shape(b.pages)] : b.doc.id));

describe("pages in pages", () => {
  test("a tree in the order of the names, without designs and videos", () => {
    const docs = [doc("b 10"), doc("b 2", "a"), doc("a"), doc("b 1", "a"), doc("v", "a", "video")];
    expect(shape(treeOf(docs))).toEqual([["a", ["b 1", "b 2"]], "b 10"]);
    expect(pathTo([...docs, doc("deep", "b 1")], "deep").map((d) => d.id)).toEqual(["a", "b 1"]);
  });
  test("a page whose place is gone, or that two tabs moved into each other, is not lost", () => {
    expect(shape(treeOf([doc("x", "gone")]))).toEqual(["x"]);
    const ring = [doc("x", "y"), doc("y", "x"), doc("z", "y"), doc("me", "me")];
    expect(shape(treeOf(ring)).flat(9)).toEqual(["me", "x", "y", "z"]);
  });
  test("nothing goes in under itself", () => {
    const docs = [doc("a"), doc("b", "a"), doc("c", "b")];
    expect(canHold(docs, "c", "a")).toBe(false);
    expect(canHold(docs, "a", "a")).toBe(false);
    expect(canHold(docs, "a", "c")).toBe(true);
  });
});

describe("the list on this device", () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => kept.set(k, v),
      removeItem: (k: string) => kept.delete(k),
    });
    vi.stubGlobal("indexedDB", { deleteDatabase: vi.fn() });
    vi.resetModules();
  });
  test("what a deleted page held moves up in its place", async () => {
    const { localDocs } = await import("@/lib/local-docs");
    const top = localDocs.createDoc({ title: "top" });
    const mid = localDocs.createDoc({ title: "mid", parent: top.id });
    const low = localDocs.createDoc({ title: "low", parent: mid.id });
    localDocs.remove(mid.id);
    expect(localDocs.get(low.id)?.parent).toBe(top.id);
    localDocs.remove(top.id);
    expect(localDocs.get(low.id)?.parent).toBeUndefined();
  });
});
