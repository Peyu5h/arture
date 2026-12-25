import { expect, it } from "vitest";
import { addPeaks, type MediaPool, Peaks, stepFor } from "../../src/media";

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

it("hands out a stretch of any length once all of it is measured", async () => {
  // as loud as the second it is in, so every hundredth says where it came from
  const asked: number[] = [];
  const pool = {
    sound: () =>
      async function* (from: number, to: number) {
        asked.push(from);
        for (let t = from; t < to; t++) {
          const plane = new Float32Array(1000).fill(t / 100);
          yield { timestamp: t, rate: 1000, planes: [plane, plane] };
        }
      },
  } as unknown as MediaPool;
  const peaks = new Peaks(pool);
  expect(peaks.stretch("a", 8.5, 21.25)).toBeNull();
  await peaks.measured();
  const got = peaks.stretch("a", 8.5, 21.25)!;
  expect(got).toHaveLength(1275);
  expect([got[0], got[50], got[1200], got[1274]]).toEqual(
    [8, 9, 20, 21].map((n) => Math.floor((n / 100) * 255)),
  );
  // three tiles, each read once
  expect(asked).toEqual([0, 10, 20]);
  expect(peaks.stretch("a", 3, 3.5)).toHaveLength(50);
});
