import { describe, expect, it } from "vitest";
import { applyOps, Engine, lint } from "../src";

type Props = Record<string, unknown>;
const run = (text: string, size: number, color = "#111111", font = "Geist") => ({
  text,
  font,
  weight: 400,
  size,
  color,
});

function page(items: [string, Props][]) {
  const engine = new Engine();
  const id = engine.addPage(1080, 1080, "#ffffff");
  applyOps(engine, {
    label: "t",
    ops: items.map(([type, props], i) => ({
      op: "create" as const,
      id: `tmp_${i}`,
      type: type as "text",
      parentId: id,
      props,
    })),
  });
  return { engine, id };
}
const kinds = (p: ReturnType<typeof page>, ctx?: CanvasRenderingContext2D) =>
  lint(p.engine.store, p.id, ctx).map((i) => i.kind);

// every glyph is half its font size wide
function fakeCtx() {
  const ctx = {
    font: "",
    letterSpacing: "0px",
    measureText: (s: string) => ({
      width: s.length * Number.parseFloat(/(\d+)px/.exec(ctx.font)![1]!) * 0.5,
    }),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe("lint", () => {
  it("passes a calm layout", () => {
    const p = page([
      ["text", { x: 100, y: 100, w: 880, h: 160, runs: [run("Diwali sale", 120)] }],
      ["text", { x: 100, y: 300, w: 880, h: 60, runs: [run("Sweets from ₹199", 40)] }],
      ["text", { x: 100, y: 900, w: 880, h: 50, runs: [run("Open 9 to 9", 32)] }],
    ]);
    expect(kinds(p, fakeCtx())).toEqual([]);
  });

  it("judges contrast against the shape behind the text", () => {
    const p = page([
      ["rect", { x: 0, y: 800, w: 1080, h: 280, fills: [{ t: "solid", color: "#111111" }] }],
      ["text", { x: 100, y: 880, w: 880, h: 60, runs: [run("Call now", 40, "#222222")] }],
    ]);
    expect(kinds(p)).toContain("low_contrast");
  });

  it("skips faint decorative text and flags shapes hugging an edge", () => {
    const p = page([
      ["text", { x: 600, y: 0, w: 480, h: 400, opacity: 0.12, runs: [run("12", 340, "#000000")] }],
      ["rect", { x: 12, y: 300, w: 200, h: 200, fills: [{ t: "solid", color: "#e84a2c" }] }],
    ]);
    expect(kinds(p)).toEqual(["tight_margin"]);
  });

  it("finds overflow and a lone last word when it can measure", () => {
    const p = page([
      ["text", { x: 100, y: 100, w: 500, h: 60, runs: [run("A very long headline indeed", 60)] }],
      ["text", { x: 100, y: 400, w: 430, h: 200, runs: [run("one two three four five", 40)] }],
    ]);
    expect(kinds(p, fakeCtx())).toEqual(expect.arrayContaining(["overflow", "orphan"]));
  });

  it("counts fonts and checks hierarchy", () => {
    const fonts = ["A", "B", "C", "D"];
    const p = page(
      fonts.map((f, i) => [
        "text",
        { x: 100, y: 100 + i * 200, w: 880, h: 60, runs: [run(f, 40, "#111111", f)] },
      ]),
    );
    expect(kinds(p)).toEqual(expect.arrayContaining(["too_many_fonts", "weak_hierarchy"]));
  });
});
