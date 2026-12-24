import { afterEach, beforeEach, expect, test, vi } from "vitest";

const asked: string[] = [];
let fails = 0;
beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  asked.length = 0;
  vi.stubGlobal(
    "Image",
    class {
      onload = () => {};
      onerror = () => {};
      set src(url: string) {
        asked.push(url);
        queueMicrotask(() => (asked.length > fails ? this.onload() : this.onerror()));
      }
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test.each([
  [1, true, 2],
  [9, false, 3],
])("a picture that fails %i times loads: %s", async (times, there, tries) => {
  fails = times;
  const { images } = await import("@/lib/images");
  const got = images.load("https://x.test/a.jpg");
  await vi.runAllTimersAsync();
  expect(!!(await got)).toBe(there);
  expect(asked).toHaveLength(tries);
});
