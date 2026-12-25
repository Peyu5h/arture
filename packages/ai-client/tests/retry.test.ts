import { Engine } from "@arture/engine";
import { expect, test } from "vitest";
import { liveBatch } from "../src/live";

const photo = (id: string) => (id === "pexels-1" ? "https://img.test/1.jpg" : undefined);
const box = { x: 0, y: 0, w: 500, h: 500 };

function setup() {
  const engine = new Engine();
  const page = engine.addPage(500, 500);
  const send = (ops: object[]) =>
    liveBatch(engine, page, { photo }).finish({ label: "Poster", ops }) as {
      ok: boolean;
      ids: Record<string, string>;
      errors: { message: string }[];
      next?: string;
    };
  const names = () => engine.store.childIds(page).map((id) => engine.store.get(id)!.name);
  const make = (type: string, name: string, props: object = {}) => ({
    op: "create",
    id: `tmp_${name}`,
    type,
    parentId: page,
    props: { ...box, name, ...props },
  });
  return { engine, page, send, names, make };
}

test("a photo is placed whatever its prop is called, with loose crop and tone", () => {
  const { engine, send, make } = setup();
  const tone = { crop: { x: 0.5, y: 1.2, zoom: 0.8 }, adjust: { brightness: -0.1 } };
  const r = send([make("image", "sky", { image: "photo:pexels-1", ...tone })]);
  expect(r.errors).toEqual([]);
  expect(engine.store.get(r.ids.tmp_sky!)).toMatchObject({
    asset: "https://img.test/1.jpg",
    crop: { x: 0.5, y: 1, zoom: 1 },
    adjust: { brightness: 0.9 },
  });
});

test("the failed layer goes back to its place", () => {
  const { send, names, make } = setup();
  const r = send([make("rect", "back"), make("image", "photo"), make("rect", "shade")]);
  expect(r).toMatchObject({ ok: false, next: expect.stringContaining("only the failed") });
  expect(r.errors[0]!.message).toContain("asset is missing");
  send([make("image", "photo", { asset: "photo:pexels-1" })]);
  expect(names()).toEqual(["back", "photo", "shade"]);
});

test("a whole batch sent again changes its layers instead of doubling them", () => {
  const { engine, send, names, make } = setup();
  const title = { ...make("text", "title"), text: "One" };
  send([make("image", "photo"), title]);
  const r = send([make("image", "photo", { asset: "photo:pexels-1" }), { ...title, text: "Two" }]);
  expect(r.ok).toBe(true);
  expect(names()).toEqual(["photo", "title"]);
  expect(engine.store.get(r.ids.tmp_title!)).toMatchObject({ runs: [{ text: "Two" }] });
});

test("a failed page edit also makes the next batch a second try", () => {
  const { page, send, names, make } = setup();
  const back = (background: unknown) => ({ op: "update", id: page, props: { background } });
  expect(send([back(4), make("rect", "a")]).ok).toBe(false);
  expect(send([back("#101010"), make("rect", "a")]).ok).toBe(true);
  expect(names()).toEqual(["a"]);
});

test("creating the page sets up the open one, under the name it was given", () => {
  const { engine, page, send, names, make } = setup();
  const sheet = { op: "create", id: "bg", type: "page", parentId: page, props: { x: 9, h: 700 } };
  const r = send([sheet, { ...make("rect", "a"), parentId: "bg" }]);
  expect(r.errors).toEqual([]);
  expect(engine.store.get(page)).toMatchObject({ x: 0, h: 700 });
  expect(names()).toEqual(["a"]);
  expect(send([{ ...make("rect", "b"), parentId: "bg" }]).ok).toBe(true);
  expect(names()).toEqual(["a", "b"]);
});

test("the first page of a new design is the open one, the rest are added after it", () => {
  const { engine, page, send, make } = setup();
  const sheet = (id: string) => ({ op: "create", id, type: "page", props: {} });
  const r = send([sheet("tmp_1"), sheet("tmp_2"), { ...make("rect", "b"), parentId: "tmp_2" }]);
  expect(r).toMatchObject({ ok: true, ids: { tmp_1: page } });
  const { ids } = send([sheet("tmp_3"), { ...make("rect", "a"), parentId: "tmp_1" }]);
  const [first, second, third] = engine.store.pages().map((p) => p.id);
  expect([first, second, third]).toEqual([page, r.ids.tmp_2, ids.tmp_3]);
  expect(engine.store.childIds(first!)).toHaveLength(1);
  expect(engine.store.childIds(second!)).toHaveLength(1);
});

test("an open page that was set up by its id is not taken for a new one", () => {
  const { engine, page, send } = setup();
  const sheet = (id: string) => ({ op: "create", id, type: "page", props: {} });
  send([{ op: "update", id: page, props: { h: 700 } }, sheet("tmp_2"), sheet("tmp_3")]);
  expect(engine.store.pages().map((p) => p.h)).toEqual([700, 700, 700]);
});

test("a name used again after a good batch is a new layer", () => {
  const { send, names, make } = setup();
  send([make("rect", "a")]);
  send([make("rect", "a")]);
  expect(names()).toEqual(["a", "a"]);
});

test("a name from an earlier batch still points at its layer", () => {
  const { engine, send, make } = setup();
  const { ids } = send([make("rect", "a")]);
  const r = send([{ op: "update", id: "tmp_a", props: { x: 40 } }]);
  expect(r.ok).toBe(true);
  expect(engine.store.get(ids.tmp_a!)).toMatchObject({ x: 40 });
});

test("an id with a wrong letter still means the only layer it can", () => {
  const { engine, page, send, make } = setup();
  const id = send([make("rect", "band")]).ids.tmp_band!;
  const wrong = `${id.slice(0, 4)}${id[4] === "x" ? "y" : "x"}${id.slice(5)}`;
  expect(send([{ op: "update", id: wrong, props: { w: 200 } }]).errors).toEqual([]);
  expect(engine.store.get(id)).toMatchObject({ w: 200 });
  expect(send([{ op: "update", id: "abcdefghij", props: { w: 90 } }]).errors).toHaveLength(1);
  expect(engine.store.childIds(page)).toEqual([id]);
});
