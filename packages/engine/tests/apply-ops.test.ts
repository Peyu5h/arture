import { describe, expect, it } from "vitest";
import { applyOps, Engine, lint, outline } from "../src";

function setup() {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080);
  return { engine, page };
}

describe("applyOps", () => {
  it("creates nested nodes with tmp ids and resolves text roles", () => {
    const { engine, page } = setup();
    const r = applyOps(engine, {
      label: "poster",
      ops: [
        {
          op: "create",
          id: "tmp_card",
          type: "frame",
          parentId: page,
          props: { x: 80, y: 80, w: 920, h: 600, fills: [{ t: "solid", color: "#111111" }] },
        },
        {
          op: "create",
          id: "tmp_title",
          type: "text",
          parentId: "tmp_card",
          textRole: "h1",
          text: "Diwali sale",
          props: { x: 40, y: 40, w: 800, h: 80 },
        },
      ],
    });
    expect(r.errors).toEqual([]);
    expect(r.applied).toBe(2);
    const title = engine.store.get(r.ids.tmp_title!);
    expect(title?.type === "text" && title.runs[0]?.size).toBe(64);
    expect(title?.type === "text" && title.runs[0]?.color).toBe("#ffffff");
    expect(engine.store.childIds(r.ids.tmp_card!)).toEqual([r.ids.tmp_title]);
  });

  it("puts a layer beside one made in the same batch", () => {
    const { engine, page } = setup();
    const rect = { op: "create", type: "rect", parentId: page };
    const { ids } = applyOps(engine, {
      label: "stack",
      ops: [
        { ...rect, id: "tmp_a" },
        { ...rect, id: "tmp_b" },
        { ...rect, id: "tmp_under", at: { before: "tmp_a" } },
        { ...rect, id: "tmp_c" },
        { op: "reorder", id: "tmp_c", to: { after: "tmp_a" } },
        { op: "move", id: "tmp_b", parentId: page, at: { before: "tmp_under" } },
      ],
    });
    const { tmp_a: a, tmp_b: b, tmp_c: c, tmp_under: under } = ids;
    expect(engine.store.childIds(page)).toEqual([b, under, a, c]);
  });

  it("keeps the look of words that change, whatever else is sent along", () => {
    const { engine, page } = setup();
    const look = { font: "Outfit", weight: 800, size: 40, color: "#ffeedd" };
    const { ids } = applyOps(engine, {
      label: "a line",
      ops: [
        {
          op: "create",
          id: "tmp_t",
          type: "text",
          parentId: page,
          text: "Out 14 May",
          props: look,
        },
      ],
    });
    const id = ids.tmp_t!;
    const ops = [{ op: "text", id, text: "Out 21 May", role: "body", color: "auto" }];
    expect(applyOps(engine, { label: "a date", ops }).errors).toEqual([]);
    expect(engine.store.get(id)).toMatchObject({ runs: [{ text: "Out 21 May", ...look }] });
    const [, item] = outline(engine.store);
    expect(item).toMatchObject(look);
  });

  it("reports readable errors and keeps valid ops", () => {
    const { engine, page } = setup();
    const r = applyOps(engine, {
      label: "mixed",
      ops: [
        { op: "create", id: "tmp_a", type: "rect", parentId: page, props: { w: 10, h: 10 } },
        { op: "update", id: "missing", props: { x: 1 } },
        { op: "create", id: "tmp_b", type: "rect", parentId: page, props: { w: -5 } },
        { op: "text", id: "tmp_a", text: "x" },
      ],
    });
    expect(r.applied).toBe(1);
    expect(r.errors.map((e) => e.index)).toEqual([1, 2, 3]);
    expect(r.errors[0]?.message).toContain("does not exist");
  });

  it("refuses locked nodes, frozen keys and cycles", () => {
    const { engine, page } = setup();
    const { ids } = applyOps(engine, {
      label: "base",
      ops: [
        { op: "create", id: "tmp_f", type: "frame", parentId: page },
        { op: "create", id: "tmp_g", type: "frame", parentId: "tmp_f" },
        { op: "create", id: "tmp_l", type: "rect", parentId: page, props: { locked: true } },
      ],
    });
    const r = applyOps(engine, {
      label: "bad",
      ops: [
        { op: "update", id: ids.tmp_l!, props: { x: 5 } },
        { op: "update", id: ids.tmp_f!, props: { parentId: "x" } },
        { op: "move", id: ids.tmp_f!, parentId: ids.tmp_g! },
      ],
    });
    expect(r.applied).toBe(0);
    expect(r.errors.map((e) => e.message)).toEqual([
      expect.stringContaining("locked"),
      expect.stringContaining("cannot update parentId"),
      expect.stringContaining("cycle"),
    ]);
  });

  it("orders siblings and reorders to back", () => {
    const { engine, page } = setup();
    const { ids } = applyOps(engine, {
      label: "three",
      ops: ["a", "b", "c"].map((k) => ({
        op: "create",
        id: `tmp_${k}`,
        type: "rect",
        parentId: page,
      })),
    });
    applyOps(engine, { label: "back", ops: [{ op: "reorder", id: ids.tmp_c!, to: "back" }] });
    expect(engine.store.childIds(page)).toEqual([ids.tmp_c, ids.tmp_a, ids.tmp_b]);
  });

  it("outlines and lints", () => {
    const { engine, page } = setup();
    applyOps(engine, {
      label: "lint",
      ops: [
        {
          op: "create",
          id: "tmp_t",
          type: "text",
          parentId: page,
          text: "tiny",
          props: {
            x: 10,
            y: 10,
            w: 100,
            h: 20,
            runs: [{ text: "tiny", font: "Geist", weight: 400, size: 8, color: "#eeeeee" }],
          },
        },
        { op: "create", id: "tmp_off", type: "rect", parentId: page, props: { x: 2000, y: 0 } },
      ],
    });
    expect(outline(engine.store).map((o) => o.type)).toEqual(["page", "text", "rect"]);
    expect(
      lint(engine.store, page)
        .map((i) => i.kind)
        .sort(),
    ).toEqual(["low_contrast", "off_page", "tight_margin", "tiny_text"]);
  });

  it("takes null for none", () => {
    const { engine, page } = setup();
    const at = { x: 0, y: 0, w: 10, h: 10 };
    const none = { mask: null, crop: null, blend: null, radius: null, shadow: null, name: null };
    const props = { ...at, ...none, asset: "https://x.test/a.png" };
    const ops = [{ op: "create", id: "tmp_a", type: "image", parentId: page, props }];
    const { errors, ids } = applyOps(engine, { label: "photo", ops });
    expect(errors).toEqual([]);
    const id = ids.tmp_a!;
    const update = (props: object) =>
      applyOps(engine, { label: "mask", ops: [{ op: "update", id, props }] }).errors;
    expect(update({ mask: "M0 0h9v9z" })).toEqual([]);
    expect(update({ mask: null })).toEqual([]);
    expect(engine.store.get(id)).not.toHaveProperty("mask", "M0 0h9v9z");
  });

  it("names every layer it made, whatever id the model chose", () => {
    const { engine, page } = setup();
    const props = { x: 0, y: 0, w: 10, h: 10 };
    const r = applyOps(engine, {
      label: "two",
      ops: [
        { op: "create", id: "tmp_a", type: "rect", parentId: page, props },
        { op: "create", id: "date_line", type: "rect", parentId: page, props },
      ],
    });
    expect(Object.values(r.ids).sort()).toEqual([...engine.store.childIds(page)].sort());
  });
});

it("pages are created, drawn on in the same batch and deleted, but never the last", () => {
  const engine = new Engine();
  const first = engine.addPage(1080, 1350, "#101418");
  const next = (id: string, more = {}) => ({ op: "create", id, type: "page", props: {}, ...more });
  const r = applyOps(engine, {
    label: "Carousel",
    ops: [
      next("tmp_2"),
      { op: "create", id: "tmp_dot", type: "ellipse", parentId: "tmp_2", props: { w: 9, h: 9 } },
      next("tmp_mid", { props: { w: 500, x: 40 }, at: { after: first } }),
      next("tmp_bad", { props: { w: -1 } }),
    ],
  });
  expect(r.errors).toEqual([{ index: 3, message: expect.stringMatching(/^invalid page: w/) }]);
  const [mid, two] = [r.ids.tmp_mid!, r.ids.tmp_2!];
  expect(engine.store.pages().map((p) => p.id)).toEqual([first, mid, two]);
  expect(engine.store.get(two)).toMatchObject({ w: 1080, h: 1350, background: "#101418" });
  expect(engine.store.get(mid)).toMatchObject({ w: 500, h: 1350, x: 0 });
  expect(engine.store.childIds(two)).toEqual([r.ids.tmp_dot]);

  const gone = applyOps(engine, {
    label: "Delete pages",
    ops: [two, mid, first].map((id) => ({ op: "delete", id })),
  });
  expect(gone.errors).toEqual([{ index: 2, message: "a design keeps at least one page" }]);
  expect([...engine.store.all()].map((n) => n.id)).toEqual([first]);
  engine.history.undo();
  engine.history.undo();
  expect(engine.store.pages().map((p) => p.id)).toEqual([first]);
});
