import type { NodeOf } from "@arture/schema";
import { describe, expect, it } from "vitest";
import { layoutLines } from "../../src";

// monospace stand-in: every glyph is 10px, plus letter spacing when set
function fakeCtx() {
  const ctx = {
    font: "",
    letterSpacing: "0px",
    measureText: (s: string) => ({ width: s.length * (10 + Number.parseFloat(ctx.letterSpacing)) }),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

function text(t: string, w: number, spacing?: number): NodeOf<"text"> {
  return {
    id: "t",
    type: "text",
    parentId: null,
    index: "a0",
    x: 0,
    y: 0,
    w,
    h: 100,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    sizingW: "fixed",
    sizingH: "fixed",
    runs: [{ text: t, font: "Geist", weight: 400, size: 10, color: "#000000", spacing }],
    align: "left",
    valign: "top",
    lineHeight: 1.2,
    autoSize: "height",
  };
}

describe("layoutLines", () => {
  it("keeps hard line breaks", () => {
    expect(layoutLines(fakeCtx(), text("Festival\nof sweets", 1000)).lines).toEqual([
      "Festival",
      "of sweets",
    ]);
  });

  it("wraps inside each paragraph", () => {
    expect(layoutLines(fakeCtx(), text("aaa bbb\nccc", 50)).lines).toEqual(["aaa", "bbb", "ccc"]);
  });

  it("measures with letter spacing", () => {
    expect(layoutLines(fakeCtx(), text("aaa bbb", 75, 5)).lines).toEqual(["aaa", "bbb"]);
  });
});
