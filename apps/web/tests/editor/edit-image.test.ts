import { Engine } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { beforeEach, expect, test, vi } from "vitest";
import { editImage, photoJobs } from "@/editor/edit-image";

const fake = vi.hoisted(() => ({ edit: vi.fn(), alpha: 255 }));
const photo = { naturalWidth: 900, naturalHeight: 600 };
vi.mock("@/lib/edit-photo", () => ({ editPhoto: fake.edit }));
vi.mock("@/lib/images", () => ({
  images: { load: async () => photo, get: (ref: string) => (ref === "other" ? {} : photo) },
}));
// a cut-out whose subject is the middle ninth of the picture
vi.mock("@/lib/pixels", async (real) => ({
  ...(await real<object>()),
  sample: () => {
    const data = new Uint8ClampedArray(90 * 60 * 4);
    for (let y = 20; y < 40; y++)
      for (let x = 30; x < 60; x++) data[(y * 90 + x) * 4 + 3] = fake.alpha;
    return { data, width: 90, height: 60 };
  },
}));

const URL = "https://res.cloudinary.com/demo/image/upload/s--abcdefgh--/x/v1/arture/a.webp";
const image = (engine: Engine, id: string) => engine.store.get(id) as NodeOf<"image">;
function design(props: object = {}) {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080);
  const box = { x: 90, y: 60, w: 900, h: 600, rotation: 0, opacity: 1, visible: true };
  engine.transact(() =>
    engine.writeNode({
      ...box,
      id: "p",
      type: "image",
      parentId: page,
      index: "a0",
      locked: false,
      asset: "one",
      fit: "crop",
      ...props,
    } as NodeOf<"image">),
  );
  return engine;
}
beforeEach(() => {
  fake.alpha = 255;
  fake.edit.mockReset().mockResolvedValue({ ok: true, url: URL, w: 900, h: 600 });
});

test("a cut-out closes in on its subject as one undo step", async () => {
  const engine = design();
  const before = image(engine, "p");
  expect(await editImage(engine, "p", { edit: "cutout" })).toEqual({ ok: true, url: URL });
  const after = image(engine, "p");
  expect(after.asset).toBe(URL);
  // the middle ninth, with a pixel of the small copy to spare all round
  expect(after).toMatchObject({ x: 380, y: 250, w: 320, h: 220, fit: "crop" });
  expect(photoJobs.get("p")).toMatchObject({ state: "done" });
  engine.history.undo();
  expect(image(engine, "p")).toEqual(before);
});

test("an expanded photo takes the shape of the page when nobody says", async () => {
  fake.edit.mockResolvedValue({ ok: true, url: URL, w: 900, h: 900 });
  const engine = design();
  await editImage(engine, "p", { edit: "expand" });
  expect(fake.edit.mock.calls[0]![1]).toMatchObject({ edit: "expand", ratio: "1:1" });
  expect(image(engine, "p")).toMatchObject({ x: 90, y: -90, w: 900, h: 900 });
});

test("a photo is not expanded to the shape it has", async () => {
  const asked = { edit: "expand", ratio: "3:4" } as const;
  Object.assign(photo, { naturalWidth: 600, naturalHeight: 800 });
  const r = await editImage(design(), "p", asked);
  Object.assign(photo, { naturalWidth: 900, naturalHeight: 600 });
  expect(r).toMatchObject({ error: expect.stringContaining("already 3:4") });
  expect(fake.edit).not.toHaveBeenCalled();
});

test("erasing the background is a cut-out", async () => {
  await editImage(design(), "p", { edit: "erase", what: "the background" });
  expect(fake.edit.mock.calls[0]![1]).toMatchObject({ edit: "cutout" });
});

test("the layer is left alone when the edit fails, finds nothing, or comes too late", async () => {
  const engine = design();
  const before = image(engine, "p");
  fake.edit.mockResolvedValueOnce({ ok: false, error: "No." });
  expect(await editImage(engine, "p", { edit: "enhance" })).toEqual({ ok: false, error: "No." });
  expect(photoJobs.get("p")).toMatchObject({ state: "error", error: "No." });
  fake.alpha = 0;
  expect(await editImage(engine, "p", { edit: "cutout" })).toMatchObject({
    error: expect.stringContaining("subject"),
  });
  expect(image(engine, "p")).toEqual(before);

  fake.edit.mockImplementationOnce(async () => {
    engine.transact(() => engine.patchNode("p", { asset: "other" }));
    return { ok: true, url: URL, w: 900, h: 600 };
  });
  expect(await editImage(engine, "p", { edit: "enhance" })).toMatchObject({ ok: false });
  expect(image(engine, "p").asset).toBe("other");
  fake.edit.mockImplementationOnce(async () => {
    engine.transact(() => engine.removeNode("p"));
    return { ok: true, url: URL, w: 900, h: 600 };
  });
  expect(await editImage(engine, "p", { edit: "enhance" })).toMatchObject({ ok: false });
});

test("moved while waiting, it is edited where it is now", async () => {
  const engine = design();
  fake.edit.mockImplementationOnce(async () => {
    engine.transact(() => engine.patchNode("p", { x: 190 }));
    return { ok: true, url: URL, w: 900, h: 600 };
  });
  await editImage(engine, "p", { edit: "cutout" });
  expect(image(engine, "p").x).toBe(480);
});

test("one edit at a time, never a drawing or a locked layer", async () => {
  const engine = design();
  const first = editImage(engine, "p", { edit: "cutout" });
  expect(await editImage(engine, "p", { edit: "enhance" })).toMatchObject({
    error: expect.stringContaining("already being edited"),
  });
  await first;
  expect(await editImage(design({ locked: true }), "p", { edit: "cutout" })).toMatchObject({
    ok: false,
  });
  expect(await editImage(design({ asset: "a.svg" }), "p", { edit: "cutout" })).toMatchObject({
    ok: false,
  });
  expect(fake.edit).toHaveBeenCalledTimes(1);
});

test("stopping leaves no message behind", async () => {
  const engine = design();
  fake.edit.mockImplementationOnce(
    (_a, _e, stop: AbortSignal) =>
      new Promise((done) => {
        stop.addEventListener("abort", () => done({ ok: false, error: "Stopped." }));
      }),
  );
  const r = editImage(engine, "p", { edit: "cutout" });
  await vi.waitFor(() => expect(fake.edit).toHaveBeenCalled());
  const job = photoJobs.get("p");
  if (job?.state === "busy") job.stop();
  expect((await r).ok).toBe(false);
  expect(photoJobs.get("p")).toBeUndefined();
});
