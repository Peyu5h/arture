import type { Node } from "@arture/schema";
import { expect, test } from "vitest";
import { cropGeometry, panCrop } from "@/editor/crop";

const img = {
  id: "i",
  type: "image",
  w: 100,
  h: 100,
  fit: "crop",
  crop: { x: 0.5, y: 0.5, zoom: 1 },
} as Extract<Node, { type: "image" }>;
const box = { x: 10, y: 0, w: 100, h: 100 };

test("the whole photo sits around the frame, centred on the focus", () => {
  expect(cropGeometry(img, 200, 100, box).full).toEqual({ x: -40, y: 0, w: 200, h: 100 });
  // at 2x screen scale the photo grows with the frame
  expect(cropGeometry(img, 200, 100, { ...box, w: 200, h: 200 }).full.w).toBe(400);
});

test("dragging moves the photo with the pointer and stops at its edges", () => {
  expect(panCrop(img, 200, 100, box, 20, 0)).toEqual({ x: 0.4, y: 0.5, zoom: 1 });
  expect(panCrop(img, 200, 100, box, 500, 0).x).toBe(0.25);
  expect(panCrop(img, 200, 100, box, -500, 0).x).toBe(0.75);
  // in a mirrored photo the other half comes into view
  expect(panCrop({ ...img, flip: "x" }, 200, 100, box, 20, 0).x).toBe(0.6);
  // no slack vertically at zoom 1
  expect(panCrop(img, 200, 100, box, 0, 40).y).toBe(0.5);
  expect(panCrop({ ...img, crop: { x: 0.5, y: 0.5, zoom: 2 } }, 200, 100, box, 0, 20).y).toBe(0.4);
});
