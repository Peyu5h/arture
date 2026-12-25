import type { Library } from "@arture/assets";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const LIB: Library = {
  v: 1,
  sets: [
    {
      id: "arture",
      name: "Arture",
      licence: "MIT",
      kind: "illustration",
      vb: 1000,
      cats: ["corner decoration", "background texture"],
    },
    { id: "game-icons", name: "Solid", licence: "CC-BY-3.0", kind: "illustration", vb: 512 },
  ],
  items: [
    ["floral-corner", 0, 2, -1, 0, 100, 1 << 9],
    ["sunburst", 0, 1, 0, 1],
    ["star", 1, 1, 0],
  ],
  tags: { "floral corner": "wedding" },
};
const CHUNK = { sunburst: ["f", "M0 0h9v9Z", 0, 0], star: ["f", "M1 1h9v9Z", 0, 0] };

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());
const load = () => import("@/lib/library-search");
const serve = (related: unknown, lib: unknown = LIB) => {
  const fetch = vi.fn(async (url: string) =>
    url.includes("/related")
      ? Response.json(related)
      : url.endsWith("index.json")
        ? Response.json(lib, { status: lib ? 200 : 404 })
        : Response.json(CHUNK),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const none = { ok: false, error: "no embedding key" };
const page = { w: 1000, h: 1000 };

test("finds shapes for an idea no shape is named after", async () => {
  const fetch = serve({ ok: true, ideas: [], shapes: [["wave lines", 0.41]] });
  const { findDrawings } = await load();
  const names = async (q: string) => (await findDrawings(q, page, 3)).map((s) => s.name);
  expect(await names("Ocean feeling")).toContain("wave lines");
  await names("ocean feeling");
  expect(fetch.mock.calls.filter(([url]) => url.includes("/related"))).toHaveLength(1);
});

test("says where a drawing goes, how big it is and what colours it has", async () => {
  serve(none);
  const { findDrawings, drawingOf } = await load();
  const [corner] = await findDrawings("wedding corner", page);
  expect(corner).toEqual({
    name: "floral corner",
    use: "corner decoration",
    size: [500, 500],
    at: [0, 0],
    colours: ["pink"],
  });
  expect(drawingOf("floral corner")).toEqual({
    asset: "/assets/library/svg/arture/floral-corner.svg",
  });
});

test("a name a shape already has comes with its set, and stays the same", async () => {
  serve(none);
  const { findDrawings, drawingOf } = await load();
  for (let i = 0; i < 2; i++) {
    const names = (await findDrawings("star", page)).map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(["star", "game-icons:star"]));
  }
  expect(drawingOf("game-icons:star")).toMatchObject({ d: "M1 1h9v9Z", box: [512, 512] });
});

test("carries on with plain shapes when the library is away", async () => {
  serve(none, null);
  const { findDrawings } = await load();
  expect((await findDrawings("heart", page))[0]).toMatchObject({ name: "heart", colours: "any" });
});
