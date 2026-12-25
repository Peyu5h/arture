import { expect, it } from "vitest";
import { tidy } from "../scripts/sets";

it("shortens an outline without moving it", () => {
  // two numbers with no space between them, and an arc whose flags run into the next one
  expect(tidy('<path d="M1.5.1234-2.71828l3.14159.5a1 1 0 01.123.456z"/>')).toBe(
    '<path d="M 1.5 0.12 -2.72l 3.14 0.5a1 1 0 01.123.456z"/>',
  );
});

it("leaves a gradient's matrix alone", () => {
  const gradient = '<radialGradient gradientTransform="matrix(0 .01234 -.04321 0 1 1)"/>';
  expect(tidy(gradient)).toBe(gradient);
});
