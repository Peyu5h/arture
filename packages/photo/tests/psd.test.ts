import { type Psd, readPsd, writePsd } from "ag-psd";
import { expect, it } from "vitest";
import { openPsd, savePsd } from "../src/psd";

const px = (w: number, h: number, rgba: number[]) => ({
  width: w,
  height: h,
  data: new Uint8ClampedArray(Array.from({ length: w * h }, () => rgba).flat()),
});
const file = (children: Psd["children"]) =>
  writePsd({ width: 400, height: 300, children }, { noBackground: true });

it("layers come from the bottom up, at their places", () => {
  const { w, h, layers, lost } = openPsd(
    file([
      { name: "Ground", left: 0, top: 0, imageData: px(400, 300, [10, 20, 30, 255]) },
      {
        name: "Veil",
        left: 50,
        top: 60,
        imageData: px(300, 10, [200, 100, 0, 128]),
        opacity: 0.5,
        blendMode: "linear dodge",
        clipping: true,
        hidden: true,
      },
    ]),
  );
  expect([w, h, lost]).toEqual([400, 300, []]);
  expect(layers.map((l) => l.layer.name)).toEqual(["Ground", "Veil"]);
  const veil = layers[1]!;
  expect(veil.layer).toMatchObject({
    type: "paint",
    x: 50,
    y: 60,
    w: 300,
    h: 10,
    size: [300, 10],
    blend: "add",
    clip: true,
    visible: false,
  });
  expect(veil.layer.opacity).toBeCloseTo(0.5, 2);
  // two pieces side by side, multiplied with how see-through they are
  expect(veil.pixels.map(([k]) => k)).toEqual(["0,0", "1,0"]);
  expect([...veil.pixels[0]![1].slice(0, 4)]).toEqual([100, 50, 0, 128]);
  // past the 300th px there is nothing
  expect([...veil.pixels[1]![1].slice(44 * 4, 44 * 4 + 4)]).toEqual([0, 0, 0, 0]);
});

it("a mask lies where it did over its layer", () => {
  const mask = { left: 120, top: 100, defaultColor: 0, imageData: px(20, 20, [255, 0, 0, 255]) };
  const { layers } = openPsd(
    file([{ name: "A", left: 100, top: 100, imageData: px(80, 80, [1, 2, 3, 255]), mask }]),
  );
  const { base, pieces } = layers[0]!.mask!;
  expect([base, pieces.length]).toEqual([0, 1]);
  const at = (x: number, y: number) => pieces[0]![1][y * 256 + x];
  expect([at(19, 0), at(20, 0), at(39, 19), at(40, 0), at(20, 20)]).toEqual([0, 255, 255, 0, 0]);
});

it("groups are opened, and what has no match is named", () => {
  const { layers, lost } = openPsd(
    file([
      {
        name: "Group",
        hidden: true,
        opacity: 0.5,
        children: [{ name: "In it", imageData: px(9, 9, [0, 0, 0, 255]) }],
      },
      { name: "Round", adjustment: { type: "invert" } },
      { name: "Mixer", adjustment: { type: "channel mixer" } },
    ]),
  );
  expect(layers.map((l) => l.layer.name)).toEqual(["In it", "Round"]);
  expect(layers[0]!.layer.visible).toBe(false);
  expect(layers[1]!.layer).toMatchObject({ type: "adjust", develop: { invert: true } });
  expect(lost).toEqual([
    "the groups, whose layers now lie one over another",
    "some adjustment layers",
  ]);
});

it("a file without layers is one picture, and others are refused in words", () => {
  // a head, three empty sections, and then red, green and blue one after another
  const flat = new ArrayBuffer(26 + 12 + 2 + 40 * 30 * 3);
  const v = new DataView(flat);
  v.setUint32(0, 0x38425053);
  v.setUint16(4, 1);
  v.setUint16(12, 3);
  v.setUint32(14, 30);
  v.setUint32(18, 40);
  v.setUint16(22, 8);
  v.setUint16(24, 3);
  [9, 8, 7].forEach((c, i) => {
    new Uint8Array(flat, 40 + i * 1200, 1200).fill(c);
  });
  const { layers } = openPsd(flat);
  expect(layers).toHaveLength(1);
  expect([...layers[0]!.pixels[0]![1].slice(0, 4)]).toEqual([9, 8, 7, 255]);
  expect(() => openPsd(new ArrayBuffer(40))).toThrow("not a Photoshop file");
  v.setUint32(18, 9000);
  expect(() => openPsd(flat)).toThrow("9000 × 30 px");
});

it("what is written reads back the same", () => {
  const box = { x: 10, y: 20, w: 30, h: 40 };
  const levels = { black: 0.2, mid: 1.5, white: 0.8, from: 0, to: 1 };
  const plain = { visible: true, opacity: 1, clip: false, locked: true } as const;
  const bytes = savePsd(
    ...([400, 300] as const),
    [
      {
        ...plain,
        name: "Base",
        blend: "soft-light",
        px: { ...box, data: px(30, 40, [50, 60, 70, 255]).data },
        mask: { ...box, w: 5, h: 5, data: px(5, 5, [255, 255, 255, 255]).data, off: true },
      },
      { ...plain, name: "Levels", blend: "normal", clip: true, px: null, develop: { levels } },
    ],
    px(400, 300, [1, 2, 3, 255]).data,
  );
  expect(readPsd(bytes, { useImageData: true }).imageData!.data[2]).toBe(3);
  const { layers, lost } = openPsd(bytes);
  expect(lost).toEqual([]);
  expect(layers[0]!.layer).toMatchObject({
    ...box,
    blend: "soft-light",
    maskOff: true,
    locked: true,
  });
  expect(layers[0]!.mask!.base).toBe(0);
  const back = layers[1]!.layer.develop!.levels!;
  for (const k of ["black", "mid", "white", "from", "to"] as const)
    expect(back[k]).toBeCloseTo(levels[k], 2);
});
