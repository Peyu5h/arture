import { describe, expect, it } from "vitest";
import { cursorFor } from "../../src/editor/cursor";
import { clampView } from "../../src/editor/view";

const node = (type: string, locked = false) => ({ type, locked }) as never;

describe("page stays in view", () => {
  it("a page smaller than the screen cannot leave it", () => {
    const v = { x: -5000, y: 4000, zoom: 0.5, dpr: 1 };
    clampView(v, { x: 0, y: 0, w: 1080, h: 1080 }, 1200, 800);
    const left = -v.x * v.zoom;
    const top = -v.y * v.zoom;
    expect(left).toBeGreaterThanOrEqual(48);
    expect(left + 1080 * v.zoom).toBeLessThanOrEqual(1200 - 48);
    expect(top).toBeGreaterThanOrEqual(48);
    expect(top + 540).toBeLessThanOrEqual(800 - 48);
  });

  it("a zoomed-in page can be panned to its edges but not past them", () => {
    const v = { x: -900, y: 0, zoom: 2, dpr: 1 };
    clampView(v, { x: 0, y: 0, w: 1080, h: 1080 }, 1200, 800);
    expect(-v.x * v.zoom).toBe(48);
    v.x = 5000;
    clampView(v, { x: 0, y: 0, w: 1080, h: 1080 }, 1200, 800);
    expect(-v.x * v.zoom + 2160).toBe(1200 - 48);
  });
});

describe("pointer says what will happen", () => {
  it("covers each case", () => {
    expect(cursorFor("hand")).toBe("grab");
    expect(cursorFor("select", { space: true })).toBe("grab");
    expect(cursorFor("rect")).toBe("crosshair");
    expect(cursorFor("select", { handle: "nw" })).toBe("nwse-resize");
    expect(cursorFor("select", { handle: "ne" })).toBe("nesw-resize");
    expect(cursorFor("select", { node: node("rect") })).toBe("move");
    expect(cursorFor("select", { node: node("rect", true) })).toBe("default");
    expect(cursorFor("select", { node: node("text"), selected: true })).toBe("text");
    expect(cursorFor("select", { node: node("text") })).toBe("move");
    expect(cursorFor("select")).toBe("default");
  });
});
