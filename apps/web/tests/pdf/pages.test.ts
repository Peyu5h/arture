import { applyAll, Engine, LOCAL } from "@arture/engine";
import { beforeEach, expect, it } from "vitest";
import { addPages, movePages, removePages, turnPages } from "../../src/pdf/pages";
import type { PageNode, PdfSession } from "../../src/pdf/session";

// as much of an open file as the pages need
const open = () => {
  const engine = new Engine();
  const s = {
    engine,
    chosen: [] as string[],
    get pages() {
      return engine.store.pages() as PageNode[];
    },
    choose(ids: string[]) {
      this.chosen = ids;
    },
    vp: {
      pageId: "",
      view: { zoom: 1 },
      setPage(id: string) {
        this.pageId = id;
      },
      apply: (label: string, ops: unknown[]) => applyAll(engine, { label, ops }, { origin: LOCAL }),
    },
  };
  return s as unknown as PdfSession;
};
const source = (page: number) => ({ file: "f", page, turn: 0, gone: [], strings: 0 }) as const;
let s: PdfSession;
let ids: string[];
const order = () => s.pages.map((p) => ids.indexOf(p.id)).join("");
beforeEach(() => {
  s = open();
  ids = addPages(
    s,
    [0, 1, 2, 3, 4].map((n) => ({ w: 200, h: 300, source: { ...source(n), gone: [] } })),
  );
});

it("moves pages together, in the order they have, as one step", () => {
  movePages(s, [ids[3]!, ids[1]!], ids[0]!);
  expect(order()).toBe("13024");
  movePages(s, [ids[1]!], null);
  expect(order()).toBe("30241");
  s.engine.history.undo();
  s.engine.history.undo();
  expect(order()).toBe("01234");
});

it("adds pages after another one", () => {
  const [made] = addPages(s, [{ w: 10, h: 10 }], ids[1]);
  expect(s.pages.map((p) => p.id).indexOf(made!)).toBe(2);
});

it("keeps one page, and opens the one after those that are gone", () => {
  s.vp!.setPage(ids[1]!);
  removePages(s, [ids[1]!, ids[2]!]);
  expect(order()).toBe("034");
  expect(s.vp!.pageId).toBe(ids[3]);
  removePages(s, ids);
  expect(s.pages).toHaveLength(1);
});

it("four quarter turns bring a page and what lies on it back", () => {
  const { ids: made } = s.vp!.apply("Add", [
    {
      op: "create",
      id: "tmp_1",
      type: "rect",
      parentId: ids[0],
      props: { x: 10, y: 20, w: 50, h: 30 },
    },
  ]);
  const box = () => {
    const { x, y, w, h, rotation } = s.engine.store.get(made.tmp_1!)!;
    return { x, y, w, h, rotation };
  };
  const before = box();
  turnPages(s, [ids[0]!], 90);
  expect(s.pages[0]).toMatchObject({ w: 300, h: 200, source: { turn: 90 } });
  // its middle was 35 px down from the top, which is now the right edge
  expect(box()).toMatchObject({ x: 300 - 35 - 25, y: 35 - 15, rotation: 90 });
  for (let i = 0; i < 3; i++) turnPages(s, [ids[0]!], 90);
  expect(box()).toEqual(before);
  expect(s.pages[0]).toMatchObject({ w: 200, h: 300, source: { turn: 0 } });
});
