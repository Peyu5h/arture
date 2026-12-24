import { expect, it } from "vitest";
import { addPeaks, stepFor } from "../../src/media";

it("keeps the loudest sample of each hundredth across chunk edges", () => {
  const peaks = new Uint8Array(4);
  const chunk = (timestamp: number, v: number[]) => {
    const p = Float32Array.from(v);
    addPeaks(peaks, 10, { timestamp, rate: 200, planes: [p, p] });
  };
  // two samples per peak; one sample before the tile and one past its end
  chunk(9.995, [1, 0.1, -0.5, 0.2]);
  chunk(10.015, [0.6, 0, 0, 0.25, 0.1, 1]);
  expect([...peaks].map((p) => p / 255)).toEqual(
    [0.5, 0.6, 0, 0.25].map((v) => Math.floor(v * 255) / 255),
  );
});

it("picks power of two steps no wider than asked", () => {
  expect([0.01, 0.3, 1, 1.9, 5, 70].map(stepFor)).toEqual([0.0625, 0.25, 1, 1, 4, 64]);
});
