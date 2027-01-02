import { expect, it } from "vitest";
import { bare, readTint, recolour, tinted } from "../src/tint";

const FILE = "/assets/library/pictures/solid/bell-glossy.webp";

it("keeps a colour in the address and takes it out again", () => {
  const blue = tinted(FILE, "#2F6BFF", "#ffb400");
  expect(readTint(blue)).toEqual({ file: FILE, to: "#2f6bff", from: "#ffb400" });
  expect(tinted(blue, "#14b26b", "#ffb400")).toBe(`${FILE}#tint=14b26b&from=ffb400`);
  expect(tinted(blue, "#ffb400", "#ffb400")).toBe(FILE);
  expect(bare(blue)).toBe(FILE);
});

it("changes the paint and leaves white, black and what is see-through alone", () => {
  const px = new Uint8ClampedArray([
    255, 74, 46, 255, 240, 240, 240, 255, 0, 0, 0, 255, 9, 8, 7, 0,
  ]);
  recolour(px, "#ff4a2e", "#2f6bff");
  const near = (i: number, want: number[]) =>
    want.forEach((v, k) => expect(Math.abs(px[i + k]! - v)).toBeLessThan(4));
  near(0, [0x2f, 0x6b, 0xff]);
  near(4, [240, 240, 240]);
  near(8, [0, 0, 0]);
  near(12, [9, 8, 7]);
});
