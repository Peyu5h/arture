import { Engine } from "@arture/engine";
import { expect, it } from "vitest";
import { mirror } from "../../../src/editor/ask/deck/mirror";

const box = (e: Engine, page: string, name: string) => {
  const id = e.newId();
  const at = { x: 0, y: 0, w: 10, h: 10, rotation: 0, opacity: 1, visible: true, locked: false };
  const rest = { fills: [], strokes: [], effects: [], radius: 0 };
  const sizing = { sizingW: "fixed", sizingH: "fixed" };
  e.transact(() =>
    e.writeNode({
      type: "rect",
      id,
      parentId: page,
      index: e.indexFor(page),
      name,
      ...at,
      ...rest,
      ...sizing,
    } as Parameters<Engine["writeNode"]>[0]),
  );
};
const deck = (n: number) => {
  const to = new Engine();
  const pages = Array.from({ length: n }, () => to.addPage(100, 100, "#ffffff"));
  const from = (i: number) => {
    const e = new Engine();
    const { newId } = e;
    e.newId = () => pages[i]!;
    e.addPage(100, 100, "#112233");
    e.newId = newId;
    return e;
  };
  const names = (i: number) => to.store.childIds(pages[i]!).map((id) => to.store.get(id)!.name);
  return { to, pages, from, names };
};

it("shows a drawing while it grows and leaves one undo step", () => {
  const { to, pages, from, names } = deck(1);
  const own = from(0);
  const view = mirror(own, to, pages[0]!);
  box(own, pages[0]!, "title");
  box(own, pages[0]!, "chart");
  expect(names(0)).toEqual(["title", "chart"]);
  view.keep({ notes: "Say hello" });
  expect(names(0)).toEqual(["title", "chart"]);
  expect(to.store.get(pages[0]!)).toMatchObject({ background: "#112233", notes: "Say hello" });
  to.history.undo();
  expect(names(0)).toEqual([]);
  expect(to.store.get(pages[0]!)).toMatchObject({ background: "#ffffff" });
  to.history.redo();
  expect(names(0)).toEqual(["title", "chart"]);
});

it("two that draw at once are undone one by one", () => {
  const { to, pages, from, names } = deck(2);
  const [a, b] = [from(0), from(1)];
  const [va, vb] = [mirror(a, to, pages[0]!), mirror(b, to, pages[1]!)];
  box(a, pages[0]!, "a1");
  box(b, pages[1]!, "b1");
  box(a, pages[0]!, "a2");
  va.keep({});
  box(b, pages[1]!, "b2");
  vb.keep({});
  to.history.undo();
  expect([names(0), names(1)]).toEqual([["a1", "a2"], []]);
  to.history.undo();
  expect([names(0), names(1)]).toEqual([[], []]);
});

it("an old slide stays until there is something new, and comes back when it is called off", () => {
  const { to, pages, from, names } = deck(1);
  box(to, pages[0]!, "old");
  const own = from(0);
  const view = mirror(own, to, pages[0]!);
  expect(names(0)).toEqual(["old"]);
  box(own, pages[0]!, "new");
  expect(names(0)).toEqual(["new"]);
  view.cancel();
  expect(names(0)).toEqual(["old"]);
  expect(to.store.get(pages[0]!)).toMatchObject({ background: "#ffffff" });
});

it("a page that was deleted meanwhile stays deleted", () => {
  const { to, pages, from } = deck(2);
  const own = from(0);
  const view = mirror(own, to, pages[0]!);
  to.removePage(pages[0]!);
  box(own, pages[0]!, "late");
  view.keep({});
  expect(to.store.pages().map((p) => p.id)).toEqual([pages[1]]);
});
