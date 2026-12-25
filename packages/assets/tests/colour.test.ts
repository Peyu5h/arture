import { expect, it } from "vitest";
import { colourName, mainColours } from "../src/colour";

const named = (hex: string) =>
  colourName(...(hex.match(/../g)!.map((h) => Number.parseInt(h, 16)) as [number, number, number]));

it("names colours as people do", () => {
  for (const [hex, name] of [
    ["e8412a", "red"],
    ["7a1f33", "red"],
    ["ff6a1a", "orange"],
    ["ffd23c", "yellow"],
    ["c9a24b", "gold"],
    ["1f4d3a", "green"],
    ["d4f53c", "green"],
    ["0f7a74", "teal"],
    ["2f6fe4", "blue"],
    ["cfe8f7", "blue"],
    ["14213d", "navy"],
    ["6b3fa0", "purple"],
    ["f4a6c0", "pink"],
    ["6b4226", "brown"],
    ["f6f1e7", "cream"],
    ["ffffff", "white"],
    ["8a8a8a", "grey"],
    ["121212", "black"],
  ] as const)
    expect(named(hex), hex).toBe(name);
});

it("counts an accent, not a speck, and skips what is see-through", () => {
  const of = (n: number, ...rgba: number[]) => Array.from({ length: n }, () => rgba).flat();
  const page = [
    ...of(88, 255, 255, 255, 255),
    ...of(10, 232, 65, 42, 255),
    ...of(2, 20, 33, 61, 255),
  ];
  expect(mainColours([...page, ...of(100, 0, 160, 0, 0)], 4)).toEqual(["white", "red"]);
});
