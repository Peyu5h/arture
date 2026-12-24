import { expect, it } from "vitest";
import { barTop } from "../../src/editor/geometry";

const bar = 38;
const host = { w: 800, h: 850 };
const page = { y: 100, h: 600 };

it("sits above the selection when there is room", () => {
  expect(barTop({ y: 400, h: 60 }, bar, host, page)).toBe(400 - bar - 12);
});

it("drops below a selection whose bar would cover the page header", () => {
  expect(barTop({ y: 130, h: 20 }, bar, host, page)).toBe(130 + 20 + 12);
});

it("keeps clear of the phone toolbar", () => {
  const phone = { w: 390, h: 600 };
  expect(barTop({ y: 95, h: 20 }, bar, phone, { y: -200, h: 900 })).toBe(95 + 20 + 12);
  expect(barTop({ y: 95, h: 20 }, bar, host, { y: -200, h: 900 })).toBe(95 - bar - 12);
});

it("stays on screen for a selection as tall as the page", () => {
  expect(barTop({ y: 100, h: 2000 }, bar, host, { y: 100, h: 2000 })).toBe(host.h - bar - 64);
});

it("goes over the header when the selection fills the page, not onto add page", () => {
  expect(barTop(page, bar, host, page)).toBe(100 - 34 - bar);
  // no room up there: below is the lesser evil
  expect(barTop({ y: 60, h: 600 }, bar, host, { y: 60, h: 600 })).toBe(60 + 600 + 12);
});
