import { describe, expect, it } from "vitest";
import { pathSegs, pieces } from "@/editor/export/path";

const flat = (d: string) =>
  pathSegs(d).map((s) => `${s.c}${s.p.map((v) => Math.round(v * 100) / 100).join(" ")}`);

describe("pathSegs", () => {
  it("makes every command absolute", () => {
    expect(flat("m10 10h20v5l-5 5z")).toEqual(["M10 10", "L30 10", "L30 15", "L25 20", "Z"]);
    expect(flat("M0 0 10 0 10 10")).toEqual(["M0 0", "L10 0", "L10 10"]);
  });

  it("starts again where a closed piece began", () => {
    expect(flat("M5 5h10v10zl0 20")).toEqual(["M5 5", "L15 5", "L15 15", "Z", "M5 5", "L5 25"]);
  });

  it("turns quadratics and smooth curves into cubics", () => {
    expect(flat("M0 0Q30 0 30 30T60 60")).toEqual([
      "M0 0",
      "C20 0 30 10 30 30",
      "C30 50 40 60 60 60",
    ]);
    expect(flat("M0 0C0 10 10 10 10 0s10-10 10 0")).toEqual([
      "M0 0",
      "C0 10 10 10 10 0",
      "C10 -10 20 -10 20 0",
    ]);
  });

  it("follows arcs a quarter turn at a time, with flags run together", () => {
    const half = flat("M0 10a10 10 0 0120 0");
    expect(half).toHaveLength(3);
    expect(half[1]).toBe("C0 4.48 4.48 0 10 0");
    expect(half[2]).toBe("C15.52 0 20 4.48 20 10");
    expect(flat("M0 10A10 10 0 1 0 20 10").at(1)).toMatch(/^C0 15.52/);
  });

  it("splits a drawing into its pieces", () => {
    expect(pieces(pathSegs("M0 0H1V1ZM5 5H6V6Z")).map((p) => p.length)).toEqual([4, 4]);
  });
});
