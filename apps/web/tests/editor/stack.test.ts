import { describe, expect, it } from "vitest";
import { isDeck, mostVisible, slotAt, stackBounds, stackOf } from "../../src/editor/stack";

const store = (pages: { id: string; w: number; h: number }[]) =>
  ({ pages: () => pages.map((p) => ({ ...p, type: "page" })) }) as never;

describe("stacked pages", () => {
  const s = store([
    { id: "a", w: 1080, h: 1350 },
    { id: "b", w: 1080, h: 1350 },
  ]);

  it("lays pages down one line in the active page's coordinates, tile last", () => {
    const st = stackOf(s, "b");
    const [a, b] = st.slots;
    expect(b).toMatchObject({ id: "b", x: 0, y: 0 });
    expect(a!.y).toBeLessThan(-1350);
    expect(st.add.y).toBeGreaterThan(1350);
    const bb = stackBounds(st);
    expect(bb.y).toBe(a!.y);
    expect(bb.y + bb.h).toBe(st.add.y + st.add.h);
  });

  it("finds the page or the tile under a point", () => {
    const st = stackOf(s, "a");
    expect(slotAt(st, 10, 10)).toMatchObject({ id: "a" });
    expect(slotAt(st, 10, st.slots[1]!.y + 10)).toMatchObject({ id: "b" });
    // the add page button is html, so the space under the last page is not a canvas target
    expect(slotAt(st, 10, st.add.y + 5)).toBeNull();
    expect(slotAt(st, -50, 10)).toBeNull();
  });

  it("the page filling the screen wins", () => {
    const st = stackOf(s, "a");
    const v = { x: 0, y: st.slots[1]!.y - 100, zoom: 0.5, dpr: 1 };
    expect(mostVisible(st, v, 800, 900)).toBe("b");
  });

  it("only 16:9 and 4:3 pages are decks", () => {
    expect(isDeck({ w: 1920, h: 1080 })).toBe(true);
    expect(isDeck({ w: 1024, h: 768 })).toBe(true);
    expect(isDeck({ w: 1080, h: 1080 })).toBe(false);
    expect(isDeck({ w: 1500, h: 500 })).toBe(false);
  });
});
