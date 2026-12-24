import { describe, expect, it } from "vitest";
import {
  clockText,
  elapsed,
  numbered,
  reset,
  shown,
  startAt,
  step,
  toggled,
} from "../../../src/editor/present/deck";
import { actFor } from "../../../src/editor/present/keys";

const deck = (...hidden: number[]) =>
  [1, 2, 3, 4, 5].map((n) => ({
    id: `s${n}`,
    ...(hidden.includes(n) && { skipped: true as const }),
  }));

describe("next and previous", () => {
  it("passes over hidden slides both ways and stops at the ends", () => {
    const d = deck(1, 3, 5);
    expect(step(d, "s2", 1)).toBe("s4");
    expect(step(d, "s4", -1)).toBe("s2");
    expect(step(d, "s4", 1)).toBeNull();
    expect(step(d, "s2", -1)).toBeNull();
    // from a hidden slide somebody jumped to
    expect(step(d, "s3", 1)).toBe("s4");
    expect(step(d, "s3", -1)).toBe("s2");
  });

  it("starts on the open slide, or the nearest one that is shown", () => {
    expect(startAt(deck(), "s3")).toBe("s3");
    expect(startAt(deck(3), "s3")).toBe("s4");
    expect(startAt(deck(4, 5), "s5")).toBe("s3");
    expect(startAt(deck(), "gone")).toBe("s1");
  });

  it("shows everything when everything is hidden", () => {
    expect(shown(deck(1, 2, 3, 4, 5))).toHaveLength(5);
    expect(step(deck(1, 2, 3, 4, 5), "s1", 1)).toBe("s2");
  });
});

describe("a number and Enter", () => {
  it("goes to the number on the strip, hidden slides counted", () => {
    expect(numbered(deck(2), "3")).toBe("s3");
    expect(numbered(deck(2), "2")).toBe("s2");
    expect(numbered(deck(), "40")).toBe("s5");
    expect(numbered(deck(), "0")).toBeUndefined();
    expect(numbered(deck(), "")).toBeUndefined();
  });

  it("reads digits, and Enter as next when none are typed", () => {
    const key = (k: string, more = {}) =>
      ({
        key: k,
        shiftKey: false,
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        ...more,
      }) as const;
    expect(actFor(key("1"), "")).toEqual({ digit: "1" });
    expect(actFor(key("Enter"), "12")).toBe("goto");
    expect(actFor(key("Enter"), "")).toBe("next");
    expect(actFor(key(" "), "")).toBe("next");
    expect(actFor(key(" ", { shiftKey: true }), "")).toBe("back");
    expect(actFor(key("PageDown"), "")).toBe("next");
    expect(actFor(key("B"), "")).toBe("black");
    expect(actFor(key("ArrowLeft", { metaKey: true }), "")).toBeNull();
    expect(actFor(key("q"), "")).toBeNull();
  });
});

describe("the timer", () => {
  it("pauses, goes on and starts again", () => {
    let c = { spent: 0, since: 1000 as number | null };
    expect(elapsed(c, 6000)).toBe(5000);
    c = toggled(c, 6000);
    expect(elapsed(c, 99_000)).toBe(5000);
    expect(reset(c, 99_000)).toEqual({ spent: 0, since: null });
    c = toggled(c, 10_000);
    expect(elapsed(c, 12_000)).toBe(7000);
    expect(elapsed(reset(c, 12_000), 12_500)).toBe(500);
  });

  it("reads as minutes, with hours only when there are some", () => {
    expect(clockText(0)).toBe("00:00");
    expect(clockText(65_400)).toBe("01:05");
    expect(clockText(3_725_000)).toBe("1:02:05");
  });
});
