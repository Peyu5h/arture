import { EditLayers, type PhotoStep } from "@arture/ai-client/photo";
import { add, Photo } from "@arture/photo";
import { beforeEach, expect, test } from "vitest";
import * as Y from "yjs";
import { Batch } from "@/photo/ask/edit";
import { layersOf } from "@/photo/ask/told";
import type { Session } from "@/photo/session";

let photo: Photo;
let s: Session;
beforeEach(() => {
  photo = new Photo(new Y.Doc());
  photo.edit(() => {
    photo.size = { w: 1000, h: 500 };
    add(photo, { type: "picture", name: "Sea", asset: "a", locked: true });
  });
  s = { photo, active: null, chosen: null } as unknown as Session;
});
function run(...steps: PhotoStep[]) {
  const { edits } = EditLayers.parse({ label: "a test", edits: steps });
  const batch = new Batch(s, { photos: new Map(), subject: null });
  photo.edit(() => {
    for (const q of edits) batch.run(q);
  });
}
const names = () => photo.layers.map((l) => l.name);
const sea = () => photo.layers[0]!;

test("light is laid on what was set, inside its ends, and can be forgotten", () => {
  run({ do: "light", set: { exposure: 250, grain: -5, bands: [{ band: "blue", s: 20 }] } });
  run({ do: "light", set: { contrast: 10, bands: [{ band: "blue", l: -5 }] } });
  expect(sea().develop).toEqual({ exposure: 100, contrast: 10, mix: { blue: { s: 20, l: -5 } } });
  run({ do: "light", set: { look: { id: "film", amount: 60 } }, reset: true });
  expect(sea().develop).toEqual({ look: { id: "film", amount: 60 } });
});

test("light for everything lies over all layers once there are several", () => {
  run({ do: "shape", name: "circle", color: "#ff0000", x: 10, y: 10, w: 10, h: 20 });
  run({ do: "light", set: { exposure: 10 } });
  run({ do: "light", set: { contrast: 10 } });
  expect(names()).toEqual(["Sea", "Circle", "Light"]);
  expect(photo.layers[2]!.develop).toEqual({ exposure: 10, contrast: 10 });
  expect(photo.layers[1]).toMatchObject({ x: 100, y: 50, w: 100, h: 100 });
});

test("a layer made in the batch is known by its name in the rest of it", () => {
  run(
    { do: "shape", as: "dot", name: "circle", color: "#ff0000", x: 0, y: 0, w: 10, h: 20 },
    { do: "layer", id: "dot", opacity: 40, x: 50, w: 20 },
    { do: "copy", id: "dot", as: "two" },
    { do: "order", id: "two", over: null },
  );
  expect(names()).toEqual(["Circle copy", "Sea", "Circle"]);
  // one side alone keeps the shape
  expect(photo.layers[2]).toMatchObject({ opacity: 0.4, x: 500, w: 200, h: 200 });
});

test("a crop to a shape is as large as fits round a point, and never leaves the picture", () => {
  run({ do: "crop", ratio: "4:5", x: 95 });
  expect(photo.size).toEqual({ w: 400, h: 500 });
  expect(sea().x).toBe(-600);
  run({ do: "crop", x: 50, y: 50, w: 100, h: 100 });
  expect(photo.size).toEqual({ w: 200, h: 250 });
});

test("a mistake says what is wrong", () => {
  expect(() => run({ do: "remove", id: "none" })).toThrow('there is no layer "none"');
  expect(() => run({ do: "layer", id: sea().id, x: 10 })).toThrow("locked");
  expect(() =>
    run({ do: "shape", name: "blob x", color: "#000000", x: 0, y: 0, w: 1, h: 1 }),
  ).toThrow("no shape");
  expect(() => run({ do: "mask", id: sea().id, only: { shape: "chosen" } })).toThrow("selected");
});

test("the layers are told from the top one down", () => {
  run({ do: "shape", name: "circle", color: "#ff0000", x: 25, y: 10, w: 10, h: 20 });
  const [top, low] = layersOf(s).split("\n");
  expect(top).toMatch(/^\w+ shape "Circle": at 25 10 10 20$/);
  expect(low).toMatch(/picture "Sea": whole picture, locked$/);
});
