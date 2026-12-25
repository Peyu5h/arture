import { type Entry, entries, type Library } from "@arture/assets";
import { expect, it } from "vitest";
import { boxFor, insertOps } from "@/editor/insert/ops";

const lib: Library = {
  v: 1,
  sets: [
    {
      id: "arture",
      name: "Arture",
      licence: "MIT",
      kind: "illustration",
      vb: 1000,
      cats: ["corner decoration", "border or garland", "background scene", "frame"],
    },
    { id: "tabler", name: "Tabler", licence: "MIT", kind: "icon", vb: 24 },
  ],
  items: [
    ["leafy-corner", 0, 1, 0, 0],
    ["string-lights", 0, 2, -1, 1, 500, 5],
    ["sunset-sea", 0, 2, -1, 2, 160, 66],
    ["flower-frame", 0, 1, 0, 3, 71],
    ["heart", 1, 0, 0],
  ],
};
const all = entries(lib);
const find = (name: string) => all.find((e) => e.name === name && e.set !== "shapes") as Entry;
const page = { w: 1000, h: 2000 };
const at = { x: 300, y: 400 };

it("puts a drawing where its kind belongs", () => {
  expect(boxFor(find("leafy-corner"), page, at)).toEqual({ x: 0, y: 0, w: 500, h: 500 });
  expect(boxFor(find("string-lights"), page, at)).toEqual({ x: 0, y: 0, w: 1000, h: 200 });
  expect(boxFor(find("sunset-sea"), page, at)).toEqual({ x: -1100, y: 0, w: 3200, h: 2000 });
  const frame = boxFor(find("flower-frame"), page, at);
  expect(frame.x + frame.w / 2).toBeCloseTo(500, 0);
  expect(frame.w / frame.h).toBeCloseTo(0.71, 2);
  expect(boxFor(find("heart"), page, at)).toEqual({ x: 210, y: 310, w: 180, h: 180 });
});

it("lands under the pointer when dropped", () => {
  const { x, w } = boxFor(find("leafy-corner"), page, at, true);
  expect(x + w / 2).toBe(300);
});

it("lays a background under what is there and keeps a drawing's own shape", () => {
  const box = { x: 0, y: 0, w: 10, h: 10 };
  expect(insertOps(find("sunset-sea"), box, "p")[0]).toMatchObject({ type: "image", at: "first" });
  const mono = ["f", "M0 0h9v9Z", 0, 0, 1000, 1400] as const;
  const [op] = insertOps(find("flower-frame"), box, "p", lib.sets[0], [...mono]);
  expect(op).toMatchObject({ type: "path", props: { viewBox: [1000, 1400] } });
  expect(op).not.toHaveProperty("at");
});
