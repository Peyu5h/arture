import { beforeEach, expect, it, vi } from "vitest";

const store = new Map<string, string>();
let room = Number.POSITIVE_INFINITY;
const size = () => [...store.values()].reduce((n, v) => n + v.length, 0);
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem(k: string, v: string) {
    if (size() - (store.get(k)?.length ?? 0) + v.length > room) throw new Error("full");
    store.set(k, v);
  },
  removeItem: (k: string) => store.delete(k),
});

vi.stubGlobal("indexedDB", { deleteDatabase() {} });

const entry = (id: string, more: object = {}) => ({
  id,
  title: id,
  w: 100,
  h: 100,
  updatedAt: 1,
  starred: false,
  ...more,
});
const saved = () => JSON.parse(store.get("arture:docs")!).map((d: { id: string }) => d.id);
const load = async () => (await import("../../src/lib/local-docs")).localDocs;

beforeEach(() => {
  store.clear();
  room = Number.POSITIVE_INFINITY;
  vi.resetModules();
});

it("keeps documents of a kind it does not know, without showing them", async () => {
  const list = [entry("design"), entry("later", { kind: "hologram" }), { odd: true }];
  store.set("arture:docs", JSON.stringify(list));
  const docs = await load();
  expect(docs.list().map((d) => d.id)).toEqual(["design"]);
  const { id } = docs.create(10, 10);
  expect(saved().sort()).toEqual([id, "design", "later", undefined].sort());
  docs.remove("design");
  expect(saved()).toContain("later");
});

it("gives up old pictures rather than a document when the browser is full", async () => {
  store.set("arture:docs", JSON.stringify([entry("new", { updatedAt: 9 }), entry("old")]));
  store.set("arture:thumb:new", "x".repeat(1000));
  store.set("arture:thumb:old", "x".repeat(1000));
  const docs = await load();
  room = size() + 20;
  const { id } = docs.create(10, 10);
  expect(saved()).toContain(id);
  expect(docs.thumb("old")).toBeNull();
  expect(docs.thumb("new")).not.toBeNull();
});
