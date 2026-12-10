import { describe, expect, it } from "vitest";
import { applyEffects, fitRect } from "../../src";

describe("fitRect", () => {
  it("crop covers the box from the centre", () => {
    expect(fitRect(200, 100, 100, 100, "crop")).toEqual({
      sx: 50,
      sy: 0,
      sw: 100,
      sh: 100,
      dx: 0,
      dy: 0,
      dw: 100,
      dh: 100,
    });
  });

  it("fit letterboxes inside the box", () => {
    const r = fitRect(200, 100, 100, 100, "fit");
    expect([r.dx, r.dy, r.dw, r.dh]).toEqual([0, 25, 100, 50]);
  });

  it("fill and unknown sizes stretch", () => {
    expect(fitRect(0, 0, 80, 40, "crop")).toMatchObject({ dw: 80, dh: 40 });
    expect(fitRect(10, 10, 80, 40, "fill")).toMatchObject({ dw: 80, dh: 40 });
  });
});

describe("applyEffects", () => {
  it("scales shadow and blur by the current zoom", () => {
    const ctx = {
      getTransform: () => ({ a: 2, b: 0 }),
    } as unknown as CanvasRenderingContext2D;
    applyEffects(ctx, [
      { t: "shadow", x: 0, y: 4, blur: 10, color: "#00000040" },
      { t: "blur", r: 3 },
    ]);
    expect([ctx.shadowOffsetY, ctx.shadowBlur, ctx.filter]).toEqual([8, 20, "blur(6px)"]);
  });
});
