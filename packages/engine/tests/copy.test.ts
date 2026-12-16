import { expect, it } from "vitest";
import { applyOps, copyOps, Engine } from "../src";

it("copies a page's tree into another document as one batch", () => {
  const a = new Engine();
  const pa = a.addPage(500, 500);
  applyOps(a, {
    label: "s",
    ops: [
      {
        op: "create",
        id: "tmp_f",
        type: "frame",
        parentId: pa,
        props: { x: 10, y: 10, w: 200, h: 200 },
      },
      {
        op: "create",
        id: "tmp_t",
        type: "text",
        parentId: "tmp_f",
        text: "Hi",
        textRole: "h2",
        props: { x: 5, y: 5, w: 100, h: 40 },
      },
      {
        op: "create",
        id: "tmp_r",
        type: "rect",
        parentId: pa,
        props: { x: 300, y: 300, w: 50, h: 50 },
      },
    ],
  });
  const b = new Engine();
  const pb = b.addPage(500, 500);
  const r = applyOps(b, { label: "copy", ops: copyOps(a.store, pa, pb) });
  expect(r.errors).toEqual([]);
  const top = b.store.childIds(pb).map((id) => b.store.get(id)!);
  expect(top.map((n) => n.type)).toEqual(["frame", "rect"]);
  const inner = b.store.childIds(top[0]!.id).map((id) => b.store.get(id)!);
  expect(inner[0]).toMatchObject({ type: "text", x: 5 });
  expect(inner[0]?.type === "text" && inner[0].runs[0]?.text).toBe("Hi");
});
