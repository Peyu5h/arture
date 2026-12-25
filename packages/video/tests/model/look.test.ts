import { expect, it } from "vitest";
import {
  FILTERS,
  FilterName,
  gradeOf,
  isPlain,
  Look,
  recropped,
  scaleTo,
  shownSize,
  wholeAt,
} from "../../src";

const through = (m: number[], [r, g, b]: number[]) =>
  [0, 4, 8].map((i) => m[i]! * r! + m[i + 1]! * g! + m[i + 2]! * b! + m[i + 3]!);

it("a look with nothing set leaves colours as they are", () => {
  const g = gradeOf({});
  expect(through(g.matrix, [0.2, 0.5, 0.8]).map((v) => Math.round(v * 1e6) / 1e6)).toEqual([
    0.2, 0.5, 0.8,
  ]);
  expect(g).toMatchObject({ contrast: 0, fade: 0, vignette: 0, blur: 0, sharpness: 0 });
  expect(isPlain(undefined) && isPlain({ amount: 40 }) && !isPlain({ warmth: 5 })).toBe(true);
});

it("mono is grey, warmth moves red and blue apart", () => {
  const [r, g, b] = through(gradeOf({ filter: "mono" }).matrix, [0.9, 0.3, 0.1]);
  expect(r).toBeCloseTo(g!, 6);
  expect(b).toBeCloseTo(g!, 6);
  const [wr, , wb] = through(gradeOf({ warmth: 50 }).matrix, [0.5, 0.5, 0.5]);
  expect(wr! - wb!).toBeGreaterThan(0.1);
});

it("a filter at no strength is no filter, and every one differs from the others", () => {
  expect(gradeOf({ filter: "noir", amount: 0 })).toEqual(gradeOf({}));
  const all = FilterName.options.map((filter) => JSON.stringify(gradeOf({ filter })));
  expect(new Set(all).size).toBe(all.length);
  expect(Object.keys(FILTERS)).toEqual(FilterName.options);
  expect(all.length).toBeGreaterThanOrEqual(12);
  expect(Look.safeParse({ warmth: 200 }).success).toBe(false);
});

it("a cropped or turned picture still fits and fills", () => {
  const [source, frame] = [
    { w: 1920, h: 1080 },
    { w: 1080, h: 1920 },
  ];
  const crop = { left: 0.25, right: 0.25, top: 0, bottom: 0 };
  expect(shownSize(source, frame, crop)).toEqual({ w: 540, h: 607.5 });
  expect(scaleTo("fit", { crop, rotation: 0 }, source, frame)).toBe(2);
  // at 45 degrees no corner of the frame may be bare
  const k = scaleTo("fill", { rotation: 45 }, source, frame);
  const half = shownSize(source, frame);
  const reach = (1080 + 1920) / 2 / Math.SQRT2;
  expect((half.h * k) / 2).toBeGreaterThanOrEqual(reach);
  expect((half.w * k) / 2).toBeGreaterThanOrEqual(reach);
});

it("a new crop leaves the rest of the picture where it is", () => {
  const [source, frame] = [
    { w: 1600, h: 900 },
    { w: 1920, h: 1080 },
  ];
  const c = { x: 300, y: -40, scale: 0.5, rotation: 30, flipX: true, flipY: false };
  const was = wholeAt(c, source, frame);
  const next = recropped(c, { left: 0.4, right: 0, top: 0.1, bottom: 0 }, source, frame);
  const now = wholeAt({ ...c, ...next, crop: next.crop ?? undefined }, source, frame);
  expect(now.x).toBeCloseTo(was.x, 2);
  expect(now.y).toBeCloseTo(was.y, 2);
  expect(next.x).not.toBe(c.x);
});

it("footage that filled the frame fills it with what a crop leaves", () => {
  const source = { w: 1920, h: 1080 };
  const c = { x: 0, y: 0, scale: 1, rotation: 0, flipX: false, flipY: false };
  const crop = { left: 0.5, right: 0, top: 0.5, bottom: 0 };
  expect(recropped(c, crop, source, source)).toEqual({ crop, x: 0, y: 0, scale: 2 });
  const back = recropped({ ...c, crop, scale: 2 }, undefined, source, source);
  expect(back).toEqual({ crop: null, x: 0, y: 0, scale: 1 });
});
