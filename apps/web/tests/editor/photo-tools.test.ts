import { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { expect, test, vi } from "vitest";
import { agentEdit } from "@/editor/photo-tools";

const edit = vi.hoisted(() =>
  vi.fn(async (..._: unknown[]) => ({ ok: false, error: "stop here" })),
);
vi.mock("@/editor/edit-image", () => ({
  editImage: edit,
  isPhoto: (n: { asset: string }) => !n.asset.endsWith(".svg"),
}));

function design(assets: Record<string, string>) {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const box = { x: 0, y: 0, w: 100, h: 100, rotation: 0, opacity: 1, visible: true, locked: false };
  engine.transact(() => {
    for (const [id, asset] of Object.entries(assets))
      engine.writeNode({
        ...box,
        id,
        asset,
        type: "image",
        parentId: page,
        index: id,
        fit: "crop",
      } as Node);
  });
  return { engine, page };
}

test("the agent may misname the only photo there is", async () => {
  const { engine, page } = design({ a: "a.jpg", b: "b.svg" });
  await agentEdit(engine, page, { id: "tmp_hero", edit: "remove background" });
  expect(edit).toHaveBeenLastCalledWith(engine, "a", { edit: "cutout" }, "ai");
});

test("with more than one, it is told which there are", async () => {
  const { engine, page } = design({ a: "a.jpg", b: "b.jpg" });
  expect(await agentEdit(engine, page, { id: "hero", edit: "erase", what: "cup" })).toEqual({
    ok: false,
    error: '"hero" is not a photo; the photos are a, b',
  });
  await agentEdit(engine, page, { id: "b", edit: "erase", what: "cup" });
  expect(edit).toHaveBeenLastCalledWith(engine, "b", { edit: "erase", what: "cup" }, "ai");
});

test("says what to do when there is nothing to edit", async () => {
  const { engine, page } = design({ b: "b.svg" });
  expect(await agentEdit(engine, page, { id: "b", edit: "cutout" })).toMatchObject({
    error: expect.stringContaining("find_photos"),
  });
  expect((await agentEdit(engine, page, { id: "b" })).ok).toBe(false);
});
