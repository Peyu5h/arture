import { beforeEach, expect, test } from "vitest";
import {
  fromPx,
  GROUPS,
  inPx,
  ownSizes,
  POPULAR,
  printOf,
  ratioOf,
  SIZES,
  sizeText,
  turned,
  withBleed,
} from "@/lib/presets";

test("units go to pixels and back", () => {
  expect(inPx(210, "mm")).toBe(794);
  expect(inPx(21, "cm")).toBe(794);
  expect(inPx(8.5, "in")).toBe(816);
  expect(inPx(500, "px")).toBe(500);
  expect(fromPx(816, "in")).toBe(8.5);
  expect(fromPx(inPx(297, "mm"), "mm")).toBeCloseTo(297, 0);
  expect(inPx(3.5, "in", 300)).toBe(1050);
});

test("there are sizes for every use, each once and each within what the canvas takes", () => {
  expect(SIZES.length).toBeGreaterThanOrEqual(24);
  expect(new Set(SIZES.map((s) => s.id)).size).toBe(SIZES.length);
  for (const s of SIZES)
    for (const side of [s.w, s.h]) {
      expect(Number.isInteger(side), s.id).toBe(true);
      expect(side).toBeLessThanOrEqual(8000);
    }
  for (const list of Object.values(GROUPS)) expect(list.length).toBeGreaterThan(2);
  expect(POPULAR.every(Boolean)).toBe(true);
});

test("a page tells from its size how it prints", () => {
  const a4 = SIZES.find((s) => s.id === "a4")!;
  const card = SIZES.find((s) => s.id === "card")!;
  expect(printOf(a4.w, a4.h)).toEqual({ ppi: 96, bleed: 0 });
  expect(printOf(card.w, card.h)).toEqual({ ppi: 300, bleed: 0 });
  expect(sizeText(withBleed(a4))).toBe("216 × 303 mm");
  expect(sizeText(withBleed(card))).toBe("3.75 × 2.25 in");
  // three millimetres of it, and an eighth of an inch
  const bled = withBleed(a4);
  expect(printOf(bled.w, bled.h).bleed / 96).toBeCloseTo(3 / 25.4, 1);
  const wide = withBleed(turned(card));
  expect(printOf(wide.w, wide.h)).toEqual({ ppi: 300, bleed: 37.5 });
  expect(printOf(1080, 1080)).toEqual({ ppi: 96, bleed: 0 });
});

test("proportions read the way people say them", () => {
  expect(ratioOf(1080, 1920)).toBe("9:16");
  expect(ratioOf(1584, 396)).toBe("4:1");
  expect(ratioOf(794, 1123)).toBe("1:1.4");
  expect(ratioOf(1200, 628)).toBe("1.9:1");
});

beforeEach(() => {
  const kept = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => kept.set(k, v),
    },
  });
});

test("the sizes somebody typed come back latest first, each once, six at most", () => {
  for (const w of [100, 200, 300, 400, 500, 600, 700, 300]) ownSizes.add({ w, h: 50, unit: "mm" });
  expect(ownSizes.list().map((s) => s.w)).toEqual([300, 700, 600, 500, 400, 200]);
  localStorage.setItem("arture:sizes", '[{"w":"wide"}]');
  expect(ownSizes.list()).toEqual([]);
});
