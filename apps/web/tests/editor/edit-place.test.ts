import { fitRect } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { expect, test } from "vitest";
import { placeCutout, placeExpanded, ratioFor } from "@/editor/edit-place";
import { subjectBox } from "@/lib/pixels";

type Photo = NodeOf<"image">;
type Size = { w: number; h: number };
const photo = (p: Partial<Photo>) =>
  ({ x: 100, y: 50, w: 600, h: 400, rotation: 0, fit: "crop", radius: 0, ...p }) as Photo;

// where a point of the photo (0..1) is drawn on the page
function drawn(n: Photo, src: Size, u: number, v: number) {
  const r = fitRect(src.w, src.h, n.w, n.h, n.fit, n.crop);
  const x = r.dx + ((u * src.w - r.sx) / r.sw) * r.dw - n.w / 2;
  const y = r.dy + ((v * src.h - r.sy) / r.sh) * r.dh - n.h / 2;
  const a = (n.rotation * Math.PI) / 180;
  return [
    n.x + n.w / 2 + x * Math.cos(a) - y * Math.sin(a),
    n.y + n.h / 2 + x * Math.sin(a) + y * Math.cos(a),
  ];
}
const near = (a: number[], b: number[]) =>
  a.forEach((v, i) => {
    expect(Math.abs(v - b[i]!), `${a} is ${b}`).toBeLessThan(0.1);
  });

const src = { w: 1800, h: 1200 };
const subject = { x: 0.4, y: 0.2, w: 0.25, h: 0.5 };
const LAYERS: [string, Partial<Photo>][] = [
  ["as it is", {}],
  ["cropped and zoomed", { w: 300, h: 500, crop: { x: 0.5, y: 0.4, zoom: 1.4 } }],
  ["whole inside its box", { w: 500, h: 500, fit: "fit" }],
  ["turned", { rotation: 30, crop: { x: 0.45, y: 0.5, zoom: 1.2 } }],
  ["stretched to its own shape", { fit: "fill", radius: 24 }],
];
for (const [how, props] of LAYERS)
  test(`a cut-out of a photo ${how} leaves the subject where it was`, () => {
    const n = photo(props);
    const after = { ...n, ...placeCutout(n, src, subject) };
    for (const [u, v] of [
      [0.45, 0.3],
      [0.6, 0.6],
      [0.52, 0.45],
    ] as const)
      near(drawn(after, src, u, v), drawn(n, src, u, v));
    // the layer closes in on the subject, never past what was in view
    expect(after.w * after.h).toBeLessThan(n.w * n.h);
    expect(after.fit).toBe("crop");
    expect(after.radius).toBe(0);
  });

test("a cut-out closes to the subject, even a very small one", () => {
  const n = photo({});
  expect(placeCutout(n, src, subject)).toMatchObject({ x: 340, y: 130, w: 150, h: 200 });
  const speck = { x: 0.96, y: 0.96, w: 0.04, h: 0.04 };
  const after = { ...n, ...placeCutout(n, src, speck) };
  expect(after.crop!.zoom).toBe(8);
  near(drawn(after, src, 0.98, 0.98), drawn(n, src, 0.98, 0.98));
});

test("a cut-out whose frame showed another part of the photo is brought into it", () => {
  const away = { crop: { x: 0.95, y: 0.5, zoom: 2 } };
  const n = photo({ w: 360, h: 520, rotation: 30, ...away });
  const after = { ...n, ...placeCutout(n, src, subject) };
  // whole, in the middle of the frame, as large as it goes
  near(drawn(after, src, 0.525, 0.45), [n.x + n.w / 2, n.y + n.h / 2]);
  expect([after.w, after.h]).toEqual([360, 480]);
  expect(fitRect(src.w, src.h, after.w, after.h, after.fit, after.crop).sw).toBeCloseTo(450, 0);
  // a mask keeps its place and shows the subject
  const crop = { x: 0.95, y: 0.5, zoom: 1.8 };
  const masked = photo({ w: 300, mask: "M0 0L100 0L50 100Z", crop });
  expect(placeCutout(masked, src, subject)).toEqual({ crop: { x: 0.525, y: 0.45, zoom: 1.8 } });
});

test("a masked or squashed photo keeps its box", () => {
  expect(placeCutout(photo({ mask: "M0 0L100 0L50 100Z" }), src, subject)).toEqual({});
  expect(placeCutout(photo({ fit: "fill", h: 600 }), src, subject)).toEqual({});
});

// the expanded picture holds the old one in its middle
const inside = (from: Size, out: Size, u: number, v: number) => {
  const k = Math.min(out.w / from.w, out.h / from.h);
  return [0.5 + ((u - 0.5) * from.w * k) / out.w, 0.5 + ((v - 0.5) * from.h * k) / out.h] as const;
};

test("an expanded layer grows round the photo it had", () => {
  const out = { w: 1800, h: 2250 };
  for (const props of [{}, { rotation: 20 }, { fit: "fill", h: 300 }] as Partial<Photo>[]) {
    const n = photo(props);
    const after = { ...n, ...placeExpanded(n, src, out, "4:5") };
    expect(after.h).toBeGreaterThan(n.h * 1.8);
    near(drawn(after, out, ...inside(src, out, 0.2, 0.9)), drawn(n, src, 0.2, 0.9));
  }
});

test("a frame that cut the photo is filled by it instead", () => {
  const n = photo({ w: 400, h: 500, crop: { x: 0.3, y: 0.5, zoom: 2 } });
  expect(placeExpanded(n, src, { w: 1800, h: 2250 }, "4:5")).toEqual({
    fit: "crop",
    crop: { x: 0.5, y: 0.5, zoom: 1 },
  });
  // asked for another shape, the layer changes
  expect(placeExpanded(n, src, { w: 2134, h: 1200 }, "16:9").w).toBeGreaterThan(400);
});

test("the shape to expand to follows the frame, then the page", () => {
  const tall = { w: 1080, h: 1920 };
  expect(ratioFor(photo({ w: 500, h: 500 }), src, tall)).toBe("1:1");
  expect(ratioFor(photo({}), src, tall)).toBe("9:16");
  // never the shape it already has
  expect(ratioFor(photo({ w: 900, h: 1200 }), { w: 900, h: 1200 }, { w: 900, h: 1200 })).not.toBe(
    "3:4",
  );
});

test("the subject is where the picture is not see-through", () => {
  const [width, height] = [20, 10];
  const data = new Uint8ClampedArray(width * height * 4);
  expect(subjectBox({ data, width, height })).toBeNull();
  for (const [x, y] of [
    [5, 3],
    [11, 6],
  ] as const)
    data[(y * width + x) * 4 + 3] = 255;
  const box = subjectBox({ data, width, height })!;
  near(
    [box.x, box.y, box.w, box.h].map((v) => v * 1000),
    [200, 200, 450, 600],
  );
});
