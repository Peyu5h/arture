import { describe, expect, it } from "vitest";
import { drawWithEffects, fitRect } from "../../src";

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

  it("crop keeps the focus point in view and clamps at the edges", () => {
    expect(fitRect(200, 100, 100, 100, "crop", { x: 0.25, y: 0.5, zoom: 1 }).sx).toBe(0);
    expect(fitRect(200, 100, 100, 100, "crop", { x: 0.7, y: 0.5, zoom: 1 }).sx).toBe(90);
    expect(fitRect(200, 100, 100, 100, "crop", { x: 1, y: 0.5, zoom: 1 }).sx).toBe(100);
    const z = fitRect(200, 100, 100, 100, "crop", { x: 0.5, y: 0.5, zoom: 2 });
    expect([z.sx, z.sy, z.sw, z.sh]).toEqual([75, 25, 50, 50]);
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

describe("drawWithEffects", () => {
  it("casts one silhouette pass per shadow at zoom, then draws once with chained blurs", () => {
    const passes: number[][] = [];
    let filter = "";
    const ctx = {
      getTransform: () => ({ a: 2, b: 0 }),
      save() {},
      restore() {},
      translate() {},
      set filter(v: string) {
        if (v !== "none") filter = v;
      },
    } as unknown as CanvasRenderingContext2D;
    const draws: string[] = [];
    drawWithEffects(
      ctx,
      [
        { t: "shadow", x: 0, y: 4, blur: 10, color: "#00000040" },
        { t: "shadow", x: 0, y: 1, blur: 2, color: "#00000020" },
        { t: "blur", r: 3 },
        { t: "blur", r: 1 },
      ],
      () => passes.push([ctx.shadowOffsetY, ctx.shadowBlur]),
      () => draws.push("node"),
    );
    expect(passes).toEqual([
      [8, 20],
      [2, 4],
    ]);
    expect(draws).toEqual(["node"]);
    expect(filter).toBe("blur(6px) blur(2px)");
  });
});
