import { expect, test } from "vitest";
import { heard } from "@/video/recorder";

test("a voice begins with the picture, and is never thrown away for a slow one", () => {
  expect(heard(4, 0.5, 30)).toEqual({ from: 15, dur: 105 });
  expect(heard(1.2, 1.2, 30)).toEqual({ from: 0, dur: 36 });
  expect(heard(1, 3, 30)).toEqual({ from: 0, dur: 30 });
  expect(heard(0, 0, 30).dur).toBe(0);
});
