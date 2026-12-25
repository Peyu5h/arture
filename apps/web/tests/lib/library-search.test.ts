import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());
const load = () => import("@/lib/library-search");
const answer = (body: unknown) => {
  const fetch = vi.fn(async (_url: string) => Response.json(body));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

test("finds shapes for an idea no shape is named after", async () => {
  const fetch = answer({ ok: true, ideas: [], shapes: [["wave lines", 0.41]] });
  const { findShapes } = await load();
  expect(await findShapes("Ocean feeling", 3)).toContain("wave lines");
  await findShapes("ocean feeling");
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("a shape's own name wins over its meaning", async () => {
  answer({ ok: true, ideas: [], shapes: [["star", 0.9]] });
  const { findShapes } = await load();
  expect((await findShapes("heart"))[0]).toBe("heart");
});

test("carries on by name when the server cannot say, and stops asking", async () => {
  const fetch = answer({ ok: false, error: "no embedding key" });
  const { findShapes } = await load();
  const { relatedTo } = await import("@/lib/related");
  expect((await findShapes("heart"))[0]).toBe("heart");
  expect(await relatedTo("star")).toBeUndefined();
  expect(fetch).toHaveBeenCalledTimes(1);
});
