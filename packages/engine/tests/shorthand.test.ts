import { describe, expect, it } from "vitest";
import { applyOps, Engine, outline } from "../src";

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
  it.each([
    { background: { fill: "#ff6a00" } },
    { background: { color: "#ff6a00" } },
    { background: { colors: ["#ff6a00"] } },
    { fill: "#ff6a00" },
  ])("a page takes its size and its colour from %j", (props) => {
    const { engine, rect } = setup();
    const page = engine.store.get(rect)!.parentId!;
    const ops = [{ op: "update" as const, id: page, props: { h: 1350, ...props } }];
    expect(applyOps(engine, { label: "p", ops }).errors).toEqual([]);
    expect(engine.store.get(page)).toMatchObject({ h: 1350, background: "#ff6a00" });
  });
  const colors = ["#ff6a00", "#000000"];
  it.each([
    { background: { colors, angle: 90 } },
    { background: { fill: { colors, angle: 90 } } },
    { background: { t: "linear", angle: 90, stops: colors.map((c, o) => ({ c, o })) } },
    { fill: { colors, angle: 90 } },
  ])("a page takes a gradient from %j", (props) => {
    const { engine, rect } = setup();
    const page = engine.store.get(rect)!.parentId!;
    const ops = [{ op: "update" as const, id: page, props }];
    expect(applyOps(engine, { label: "p", ops }).errors).toEqual([]);
    expect(engine.store.get(page)).toMatchObject({
      background: { t: "linear", angle: 90, stops: colors.map((c, o) => ({ c, o })) },
    });
  });
  it("text bends by degrees, never more than once round, and 0 sets it straight", () => {
    const { engine, text } = setup();
    const bend = (curve: number) => {
      const ops = [{ op: "update" as const, id: text, props: { curve } }];
      expect(applyOps(engine, { label: "c", ops }).errors).toEqual([]);
      return outline(engine.store).find((i) => i.id === text)?.curve;
    };
    expect([bend(150), bend(-900), bend(0)]).toEqual([150, -360, undefined]);
    expect(engine.store.get(text)).not.toHaveProperty("curve");
  });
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
  it("gives text layers their font size", () => {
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

describe("the design vocabulary the agent is taught", () => {
  const make = (type: string, props: Record<string, unknown>) => {
    const engine = new Engine();
    const page = engine.addPage(1080, 1080);
    const r = applyOps(engine, {
      label: "c",
      ops: [
        { op: "create", id: "tmp_n", type, parentId: page, props: { w: 600, h: 120, ...props } },
      ],
    });
    expect(r.errors).toEqual([]);
    return { engine, id: r.ids.tmp_n!, node: engine.store.get(r.ids.tmp_n!)! };
  };

  it("fill takes a gradient by its colours", () => {
    expect(
      make("rect", { fill: { colors: ["#112233", "#445566"], angle: 45 } }).node,
    ).toMatchObject({
      fills: [
        {
          t: "linear",
          angle: 45,
          stops: [
            { o: 0, c: "#112233" },
            { o: 1, c: "#445566" },
          ],
        },
      ],
    });
    expect(
      make("ellipse", { fill: { colors: ["#112233", "#445566", "#77889900"], radial: true } }).node,
    ).toMatchObject({ fills: [{ t: "radial", stops: [{ o: 0 }, { o: 0.5 }, { o: 1 }] }] });
  });

  it("stroke, shadow and blur are plain objects and numbers", () => {
    const { node } = make("path", {
      d: "M0 0L10 10",
      stroke: { color: "#ff0000", width: 6 },
      shadow: { x: 0, y: 8, blur: 20, color: "#00000040" },
      blur: 4,
    });
    expect(node).toMatchObject({
      strokes: [{ paint: { t: "solid", color: "#ff0000" }, width: 6 }],
      effects: [
        { t: "shadow", blur: 20 },
        { t: "blur", r: 4 },
      ],
    });
  });

  it("text takes weight, italic, letter spacing and an outline", () => {
    const { engine, id, node } = make("text", {
      text: "LOUD",
      font: "Anton",
      size: 200,
      weight: 800,
      spacing: -4,
      italic: true,
      color: "#00000000",
      stroke: { color: "#ffffff", width: 3 },
    });
    expect(node).toMatchObject({
      runs: [{ text: "LOUD", weight: 800, spacing: -4, italic: true, color: "#00000000" }],
      strokes: [{ width: 3 }],
    });
    applyOps(engine, {
      label: "u",
      ops: [{ op: "update", id, props: { letterSpacing: 2, weight: 400 } }],
    });
    expect(engine.store.get(id)).toMatchObject({ runs: [{ spacing: 2, weight: 400 }] });
  });

  it("blend, mask and photo tones are kept", () => {
    const { node } = make("image", {
      asset: "https://x.test/a.jpg",
      mask: "M0 0H100V100H0Z",
      blend: "multiply",
      adjust: { gray: 1, contrast: 1.2 },
    });
    expect(node).toMatchObject({ blend: "multiply", adjust: { gray: 1, contrast: 1.2 } });
  });

  it("forgives a near miss instead of losing the layer", () => {
    const { engine, rect, text } = setup();
    const fill = { colors: ["#111111", "#222222", "#333333"], at: [0, 1] };
    const r = applyOps(engine, {
      label: "near",
      ops: [
        { op: "update", id: rect, props: { fill } },
        { op: "update", id: text, props: { valign: "center" } },
      ],
    });
    expect(r.errors).toEqual([]);
    expect(engine.store.get(rect)).toMatchObject({
      fills: [{ stops: [{ o: 0 }, { o: 0.5 }, { o: 1 }] }],
    });
    expect(engine.store.get(text)).toMatchObject({ valign: "middle" });
  });

  it("reads tone as a change from 1 and a page's fill as its background", () => {
    const { engine } = setup();
    const page = engine.store.pages()[0]!.id;
    const adjust = { brightness: 0.02, contrast: -0.1, saturate: 0 };
    const asset = "https://img.test/1.jpg";
    const r = applyOps(engine, {
      label: "tone",
      ops: [
        { op: "update", id: page, props: { fill: "#0f5e63" } },
        { op: "create", id: "tmp_i", type: "image", parentId: page, props: { asset, adjust } },
      ],
    });
    expect(r.errors).toEqual([]);
    expect(engine.store.get(page)).toMatchObject({ background: "#0f5e63" });
    expect(engine.store.get(r.ids.tmp_i!)).toMatchObject({
      adjust: { brightness: 1.02, contrast: 0.9, saturate: 0 },
    });
  });

  it("a cut-out keeps its shape in the room it is given", () => {
    const { engine } = setup();
    const page = engine.store.pages()[0]!.id;
    const asset = "https://img.test/e_background_removal/mug.webp";
    const close = { x: 0.6, y: 0.7, zoom: 2 };
    const make = (id: string, more: object) => ({
      op: "create" as const,
      id,
      type: "image" as const,
      parentId: page,
      props: { box: [0, 0, 400, 200], asset, fit: "crop", crop: close, ...more },
    });
    const { ids } = applyOps(engine, {
      label: "place",
      ops: [
        make("tmp_a", {}),
        make("tmp_b", {}),
        make("tmp_c", { asset: "https://img.test/m.jpg" }),
      ],
    });
    const size = (id: string, props: object) => {
      applyOps(engine, { label: "size", ops: [{ op: "update", id: ids[id]!, props }] });
      return engine.store.get(ids[id]!);
    };
    const tall = { x: 100, y: 100, w: 600, h: 900 };
    const usual = { x: 0.5, y: 0.5, zoom: 1 };
    for (const _ of ["once", "again"])
      expect(size("tmp_a", { ...tall, crop: usual })).toMatchObject({
        ...{ x: 100, y: 400, w: 600, h: 300 },
        crop: close,
      });
    expect(size("tmp_b", { w: 800 })).toMatchObject({ x: 0, y: 0, w: 800, h: 400 });
    expect(size("tmp_b", { w: 100, h: 100, crop: { ...usual, zoom: 3 } })).toMatchObject({
      ...{ w: 100, h: 100 },
      crop: { zoom: 3 },
    });
    // any other photo fills the frame it is given
    expect(size("tmp_c", tall)).toMatchObject(tall);
  });

  it("draws a line that runs upwards", () => {
    const { engine } = setup();
    const page = engine.store.pages()[0]!.id;
    const props = { box: [100, 400, 300, -400], stroke: "#111111" };
    const r = applyOps(engine, {
      label: "line",
      ops: [{ op: "create", id: "tmp_l", type: "line", parentId: page, props }],
    });
    expect(r.errors).toEqual([]);
    const n = engine.store.get(r.ids.tmp_l!)!;
    // same middle, same length, turned to point up
    expect(n).toMatchObject({ x: 0, y: 200, w: 500, h: 0 });
    expect(n.rotation).toBeCloseTo(-53.13, 1);
  });
});
