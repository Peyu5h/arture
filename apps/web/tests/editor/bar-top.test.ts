import { expect, it } from "vitest";
import { barTop } from "../../src/editor/geometry";

const bar = 38;
const host = { w: 800, h: 850 };

it("sits above the selection when there is room", () => {
  expect(barTop({ y: 400, h: 60 }, bar, host, 100)).toBe(400 - bar - 12);
});

it("drops below a selection whose bar would cover the page header", () => {
  expect(barTop({ y: 130, h: 20 }, bar, host, 100)).toBe(130 + 20 + 12);
});

it("keeps clear of the phone toolbar", () => {
  const phone = { w: 390, h: 600 };
  expect(barTop({ y: 95, h: 20 }, bar, phone, -200)).toBe(95 + 20 + 12);
  expect(barTop({ y: 95, h: 20 }, bar, host, -200)).toBe(95 - bar - 12);
});

it("stays on screen for a selection as tall as the page", () => {
  expect(barTop({ y: 100, h: 2000 }, bar, host, 100)).toBe(host.h - bar - 64);
});
