import { expect, test } from "vitest";
import { applyOps, Engine, folded, lint, outline } from "../src";

// two drawings of many paths, one with a word in it, and a title
function drawn() {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000, "#ffffff");
  const create = (id: string, type: string, parentId: string, props: object) =>
    ({ op: "create", id, type, parentId, props }) as never;
  const petals = Array.from({ length: 24 }, (_, i) =>
    create(`tmp_p${i}`, "path", i < 14 ? "tmp_lotus" : "tmp_sign", {
      ...{ d: "M100 100H300V300Z", name: `Petal ${i}` },
      fill: `#${(0x102030 + i * 0x0a0b0c).toString(16)}`,
    }),
  );
  const box = { x: 0, y: 0, w: 1000, h: 1000 };
  const text = { x: 100, y: 500, w: 800, h: 90, text: "Open day", size: 80 };
  const { ids } = applyOps(engine, {
    label: "draw",
    ops: [
      create("tmp_lotus", "group", page, { ...box, name: "Lotus" }),
      create("tmp_sign", "group", page, { ...box, name: "Sign" }),
      ...petals,
      create("tmp_word", "text", "tmp_sign", { ...text, y: 700, size: 40, h: 50 }),
      create("tmp_title", "text", page, text),
    ],
  }) as { ids: Record<string, string> };
  return { engine, page, ids };
}

test("a drawing without words counts as one layer on a full page", () => {
  const { engine, page, ids } = drawn();
  const all = outline(engine.store, page);
  expect(folded(all, new Set())).toBe(all);
  const short = folded(all, new Set(), 20);
  expect(short).toHaveLength(all.length - 14);
  expect(short.find((i) => i.name === "Lotus")).toMatchObject({ layers: 14 });
  expect(short.some((i) => i.id === ids.tmp_word)).toBe(true);
  // something selected in it is still named
  expect(folded(all, new Set([ids.tmp_p3!]), 20)).toHaveLength(all.length);
});

test("the colours of a drawing are not the palette of the page", () => {
  const { engine, page } = drawn();
  expect(lint(engine.store, page).map((i) => i.kind)).not.toContain("too_many_colours");
});
