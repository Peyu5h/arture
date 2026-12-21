import { describe, expect, it } from "vitest";
import { applyOps, Engine } from "../src";

function setup() {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080);
  const r = applyOps(engine, {
    label: "setup",
    ops: [
      {
        op: "create",
        id: "tmp_r",
        type: "rect",
        parentId: page,
        props: { x: 10, y: 10, w: 100, h: 50 },
      },
      {
        op: "create",
        id: "tmp_t",
        type: "text",
        parentId: page,
        textRole: "h1",
        text: "Hello",
        props: { x: 0, y: 0, w: 600, h: 80, color: "#111111" },
      },
    ],
  });
  return { engine, rect: r.ids.tmp_r!, text: r.ids.tmp_t! };
}

describe("props the model naturally writes", () => {
  it("box sets x, y, w and h", () => {
    const { engine, rect } = setup();
    const r = applyOps(engine, {
      label: "b",
      ops: [{ op: "update", id: rect, props: { box: [1, 2, 3, 4] } }],
    });
    expect(r.errors).toEqual([]);
    expect(engine.store.get(rect)).toMatchObject({ x: 1, y: 2, w: 3, h: 4 });
  });

  it("fill or color on a shape becomes its solid fill", () => {
    const { engine, rect } = setup();
    applyOps(engine, { label: "f", ops: [{ op: "update", id: rect, props: { fill: "#22c55e" } }] });
    expect(engine.store.get(rect)).toMatchObject({ fills: [{ t: "solid", color: "#22c55e" }] });
  });

  it("text color, size and words apply to its runs; size scales mixed runs", () => {
    const { engine, text } = setup();
    const r = applyOps(engine, {
      label: "t",
      ops: [{ op: "update", id: text, props: { color: "#ff0000", size: 32, text: "Bye" } }],
    });
    expect(r.errors).toEqual([]);
    const n = engine.store.get(text);
    expect(n?.type === "text" && n.runs).toEqual([
      expect.objectContaining({ text: "Bye", color: "#ff0000", size: 32 }),
    ]);
  });

  it("unknown props are an error instead of a silent success", () => {
    const { engine, rect } = setup();
    const r = applyOps(engine, {
      label: "u",
      ops: [{ op: "update", id: rect, props: { glow: 4 } }],
    });
    expect(r.errors[0]?.message).toMatch(/unknown prop glow/);
  });
});

describe("the outline the agent reads", () => {
  it("gives text layers their font size", async () => {
    const { outline } = await import("../src");
    const { engine, text } = setup();
    const item = outline(engine.store).find((i) => i.id === text);
    expect(item?.size).toBe(64);
  });
});

describe("create takes the same props as update", () => {
  const create = (type: string, props: Record<string, unknown>) => {
    const engine = new Engine();
    const page = engine.addPage(1080, 1080);
    const r = applyOps(engine, {
      label: "c",
      ops: [
        { op: "create", id: "tmp_n", type, parentId: page, props: { w: 600, h: 120, ...props } },
      ],
    });
    return { r, node: r.ids.tmp_n ? engine.store.get(r.ids.tmp_n) : undefined };
  };

  it("text, font, size and colour inside props", () => {
    const { r, node } = create("text", { text: "Jazz", font: "Inter", size: 96, color: "#112233" });
    expect(r.errors).toEqual([]);
    expect(node).toMatchObject({
      runs: [{ text: "Jazz", font: "Inter", size: 96, color: "#112233" }],
    });
  });

  it("fill on a shape", () => {
    const { r, node } = create("rect", { fill: "#ff0000" });
    expect(r.errors).toEqual([]);
    expect(node).toMatchObject({ fills: [{ t: "solid", color: "#ff0000" }] });
  });

  it("an unknown prop is an error, not a silent default", () => {
    const { r, node } = create("rect", { colour: "#ff0000" });
    expect(r.errors[0]?.message).toContain("unknown prop colour");
    expect(node).toBeUndefined();
  });
});

describe("names a model uses for text", () => {
  it("fill is the text colour and fontSize its size", () => {
    const { engine, text } = setup();
    const r = applyOps(engine, {
      label: "t",
      ops: [{ op: "update", id: text, props: { fill: "#00aa00", fontSize: 30 } }],
    });
    expect(r.errors).toEqual([]);
    expect(engine.store.get(text)).toMatchObject({ runs: [{ color: "#00aa00", size: 30 }] });
  });
});
