import { describe, expect, it } from "vitest";
import { Node, Op, OpBatch, opBatchJsonSchema } from "../src";

describe("op schema", () => {
  it("accepts a create with tmp id and text role", () => {
    const r = Op.safeParse({
      op: "create",
      id: "tmp_title",
      type: "text",
      parentId: "page1",
      textRole: "h1",
      text: "Diwali sale",
    });
    expect(r.success).toBe(true);
  });

  it("rejects unknown op and bad color ref", () => {
    expect(Op.safeParse({ op: "explode", id: "a" }).success).toBe(false);
    expect(Op.safeParse({ op: "text", id: "a", text: "x", color: "red" }).success).toBe(false);
  });

  it("caps batch size at 60", () => {
    const ops = Array.from({ length: 61 }, (_, i) => ({ op: "delete", id: `n${i}` }));
    expect(OpBatch.safeParse({ label: "too many", ops }).success).toBe(false);
  });

  it("exports a json schema for model tools", () => {
    const schema = opBatchJsonSchema() as { type?: string };
    expect(schema.type).toBe("object");
  });
});

describe("node schema", () => {
  it("fills defaults for a rect", () => {
    const n = Node.parse({
      id: "r",
      type: "rect",
      parentId: "p",
      index: "a0",
      x: 0,
      y: 0,
      w: 10,
      h: 10,
    });
    expect(n.type === "rect" && n.fills).toEqual([]);
    expect(n.opacity).toBe(1);
  });
});

it("lining up forgives one id and the other axis's words, not a missing id", () => {
  const read = (op: object) => OpBatch.safeParse({ label: "l", ops: [op] }).data?.ops[0];
  expect(read({ op: "align", id: "a", x: "middle", y: "centre" })).toEqual({
    op: "align",
    ids: ["a"],
    x: "center",
    y: "middle",
  });
  expect(read({ op: "distribute", ids: ["a", "b", "c"], axis: "vertical" })).toMatchObject({
    axis: "y",
  });
  expect(read({ op: "align", x: "left" })).toBeUndefined();
  expect(read({ op: "delete", id: "" })).toBeUndefined();
});
