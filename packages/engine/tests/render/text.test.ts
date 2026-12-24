import type { NodeOf } from "@arture/schema";
import { describe, expect, it } from "vitest";
import { fontOf, layoutText, setFontFallbacks } from "../../src";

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

const lines = (n: NodeOf<"text">) =>
  layoutText(fakeCtx(), n).lines.map((l) => l.pieces.map((p) => p.text).join(""));
const run = (t: string, size = 10) => ({
  text: t,
  font: "Geist",
  weight: 400,
  size,
  color: "#000000",
});

describe("layoutText", () => {
  it("keeps hard line breaks", () => {
    expect(lines(text("Festival\nof sweets", 1000))).toEqual(["Festival", "of sweets"]);
  });

  it("wraps inside each paragraph and drops the space at the break", () => {
    expect(lines(text("aaa bbb\nccc", 50))).toEqual(["aaa", "bbb", "ccc"]);
  });

  it("measures with letter spacing", () => {
    expect(lines(text("aaa bbb", 75, 5))).toEqual(["aaa", "bbb"]);
  });

  it("never breaks a word where its style changes", () => {
    const n = { ...text("", 60), runs: [run("aa "), run("bb"), run("cc"), run(" dd")] };
    expect(lines(n)).toEqual(["aa ", "bbcc", "dd"].map((s) => s.trimEnd()));
  });

  it("lines up mixed sizes on one baseline and grows the line", () => {
    const n = { ...text("", 1000), runs: [run("small "), run("BIG", 30)] };
    const [line] = layoutText(fakeCtx(), n).lines;
    // 30px run: ascent 24, descent 6, line 36, half leading 3
    expect([line!.height, line!.baseline]).toEqual([36, 27]);
  });

  it("lays right to left paragraphs from the right edge", () => {
    const n = { ...text("مرحبا بك", 200) };
    const [line] = layoutText(fakeCtx(), n).lines;
    expect(line!.pieces[0]!.text).toBe("بك");
    expect(line!.pieces[line!.pieces.length - 1]!.x + 50).toBe(200);
  });
});

describe("font fallbacks", () => {
  it("follow the run's own family in every font string", () => {
    const run = { text: "₹40", font: "Inter", weight: 500, size: 20, color: "#000" };
    setFontFallbacks(["Geist", "Anek Tamil"]);
    expect(fontOf(run)).toBe('500 20px "Inter", "Geist", "Anek Tamil", sans-serif');
    setFontFallbacks([]);
    expect(fontOf(run)).toBe('500 20px "Inter", sans-serif');
  });
});

it("a line is as tall as its type says, whatever was drawn on the canvas before", () => {
  // a tall face on a canvas left with another baseline, as real ones measure it
  const ctx = {
    font: "",
    letterSpacing: "0px",
    textBaseline: "bottom",
    measureText: (t: string) => {
      const down = ctx.textBaseline === "bottom" ? 2.2 : 0;
      return {
        width: t.length * 10,
        fontBoundingBoxAscent: 11.8 + down,
        fontBoundingBoxDescent: 3.3 - down,
      };
    },
  };
  const n = { ...text("STRIDE", 200), lineHeight: 0.8 };
  const { height, lines } = layoutText(ctx as unknown as CanvasRenderingContext2D, n);
  expect(height).toBeCloseTo(8);
  expect(lines[0]!.baseline).toBeCloseTo(8.25);
});
