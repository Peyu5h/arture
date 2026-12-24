import { expect, it } from "vitest";
import { applyOps, Engine, lint, pageColour } from "../src";

const down = { fill: { colors: ["#000000", "#ffffff"], angle: 180 } };
function setup(props: Record<string, unknown>) {
  const engine = new Engine();
  const id = engine.addPage(1000, 1000);
  applyOps(engine, { label: "p", ops: [{ op: "update", id, props }] });
  const page = engine.store.get(id);
  if (page?.type !== "page") throw new Error("no page");
  return { engine, id, page };
}

it("a page is its one colour everywhere, or its gradient's colour at each point", () => {
  expect(pageColour(setup({ background: "#ff6a00" }).page, { x: 1, y: 1 })).toBe("#ff6a00");
  const { page } = setup(down);
  const at = [0, 500, 1000].map((y) => pageColour(page, { x: 300, y }));
  expect(at).toEqual(["#000000", "#808080", "#ffffff"]);
  expect(pageColour(page)).toBe("#808080");
  const round = setup({ fill: { colors: ["#000000", "#ffffff"], radial: true } }).page;
  expect(pageColour(round, { x: 500, y: 500 })).toBe("#000000");
  expect(pageColour(round, { x: 0, y: 500 })).toBe("#ffffff");
});

it("words are judged against the part of a gradient page they stand on", () => {
  const { engine, id } = setup(down);
  const line = (tmp: string, y: number) => ({
    op: "create" as const,
    id: tmp,
    type: "text" as const,
    parentId: id,
    props: { text: "Late set tonight", x: 100, y, w: 800, h: 80, size: 60, color: "#ffffff" },
  });
  const { ids } = applyOps(engine, { label: "t", ops: [line("tmp_a", 80), line("tmp_b", 840)] });
  const faint = lint(engine.store, id).filter((i) => i.kind === "low_contrast");
  expect(faint.map((i) => i.id)).toEqual([ids.tmp_b]);
});
