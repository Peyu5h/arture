import { applyOps, Engine } from "@arture/engine";
import { expect, it } from "vitest";
import { pieces } from "@/editor/insert/pieces";
import { ART, draw } from "../../../../packages/assets/drawn";

const svgOf = (name: string) => {
  const art = ART.find((a) => a.name === name)!;
  const drawn = draw(art);
  const body = "body" in drawn ? drawn.body : "";
  return { art, svg: `<svg viewBox="0 0 ${art.w} ${art.h}">${body}</svg>` };
};

it("takes a coloured drawing apart without moving any of it", () => {
  const { art, svg } = svgOf("clay oil lamp");
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const box = { x: 100, y: 50, w: art.w / 2, h: art.h / 2 };
  const r = applyOps(engine, { label: "Add", ops: pieces(svg, box, "Clay oil lamp", page) });
  expect(r.errors).toEqual([]);
  const [group] = engine.store.childIds(page).map((id) => engine.store.get(id)!);
  expect(group).toMatchObject({ type: "group", name: "Clay oil lamp", ...box });
  const shapes = engine.store.childIds(group!.id).map((id) => engine.store.get(id)!);
  expect(shapes).toHaveLength("paint" in art ? art.paint.length : 0);
  for (const s of shapes) {
    expect(s.x).toBeGreaterThanOrEqual(0);
    expect(s.y).toBeGreaterThanOrEqual(0);
    expect(s.x + s.w).toBeLessThanOrEqual(box.w + 1);
    expect(s.y + s.h).toBeLessThanOrEqual(box.h + 1);
  }
});

it("keeps what fades fading", () => {
  const svg =
    '<svg viewBox="0 0 10 10"><defs><linearGradient id="g0" x2="0" y2="1"><stop stop-color="#ff0000"/><stop offset="1" stop-color="#0000ff"/></linearGradient></defs><path fill="url(#g0)" d="M2 3l4 0l0 5Z"/></svg>';
  expect(pieces(svg, { x: 0, y: 0, w: 20, h: 20 }, "Fade", "page")[1]).toMatchObject({
    props: {
      ...{ x: 4, y: 6, w: 8, h: 10, viewBox: [4, 5], d: "M0 0l4 0l0 5Z" },
      fill: { colors: ["#ff0000", "#0000ff"], angle: 180 },
    },
  });
});

it("gives nothing for a picture it cannot read", () => {
  expect(pieces("", { x: 0, y: 0, w: 1, h: 1 }, "x", "page")).toEqual([]);
});
