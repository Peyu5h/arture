import { applyOps, Engine } from "@arture/engine";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { journalOf } from "../../src/editor/ask/kept";

// as much of indexeddb as the module uses: one "custom" store per database that exists
const dbs = new Map<string, Map<string, unknown>>();
let connections = 0;
const later = (r: Record<string, unknown>, on: string) =>
  queueMicrotask(() => (r[on] as (() => void) | undefined)?.());
const fake = {
  open(name: string) {
    const store = dbs.get(name);
    const r: Record<string, unknown> = { error: new Error("no such database") };
    if (!store) {
      later(r, "onerror");
      return r;
    }
    connections++;
    const objectStore = () => ({
      get: (k: string) => ({ result: structuredClone(store.get(k)) }),
      put: (v: unknown, k: string) => ({ result: store.set(k, structuredClone(v)) && k }),
    });
    r.result = {
      close: () => connections--,
      transaction() {
        const t: Record<string, unknown> = { objectStore };
        later(t, "oncomplete");
        return t;
      },
    };
    later(r, "onsuccess");
    return r;
  },
};
const settled = () => new Promise((r) => setTimeout(r, 5));

beforeEach(() => vi.stubGlobal("indexedDB", fake));
afterEach(() => {
  vi.unstubAllGlobals();
  dbs.clear();
});

it("keeps a request with the document and takes it back in a new tab", async () => {
  dbs.set("arture:doc:d1", new Map());
  const engine = new Engine();
  const page = engine.addPage(100, 100);
  const { journal, ready } = journalOf(engine, "d1");
  expect(journalOf(engine, "d1").journal).toBe(journal);
  await ready;
  journal.begin();
  const op = { op: "create", id: "tmp_r", type: "rect", parentId: page, props: { w: 9, h: 9 } };
  applyOps(engine, { label: "x", ops: [op] });
  journal.name("m1");
  await settled();

  const ydoc = new Y.Doc();
  Y.applyUpdate(ydoc, Y.encodeStateAsUpdate(engine.ydoc));
  const again = new Engine(ydoc);
  const next = journalOf(again, "d1");
  await next.ready;
  expect(next.journal.canRestore("m1")).toBe(true);
  next.journal.restore("m1");
  expect(again.store.childIds(page)).toEqual([]);
  await settled();
  expect(dbs.get("arture:doc:d1")?.get("requests")).toEqual([]);
  expect(connections).toBe(0);
});

it("does not bring a deleted document back", async () => {
  const { journal, ready } = journalOf(new Engine(), "gone");
  await ready;
  journal.begin();
  journal.name("m1");
  await settled();
  expect(dbs.size).toBe(0);
});
