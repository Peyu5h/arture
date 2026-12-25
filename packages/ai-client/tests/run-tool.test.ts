import { applyOps, Engine } from "@arture/engine";
import { drawing, PAIRINGS, TEMPLATES } from "@arture/templates";
import { expect, test } from "vitest";
import { ReadDocResult, runTool } from "../src";

const setup = () => {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080, "#ffffff");
  return {
    engine,
    page,
    run: (name: string, input: unknown): unknown => runTool(engine, page, name, input),
  };
};

test("design kit returns palettes, pairings and sizes for the page", () => {
  const { run } = setup();
  const r = run("design_kit", { query: "diwali sweets", script: "devanagari" }) as {
    palettes: { id: string }[];
    pairings: { script: string }[];
    sizes: { body: number };
  };
  expect(r.palettes[0]!.id).toBe("diwali-maroon");
  expect(r.pairings.every((p) => p.script === "devanagari")).toBe(true);
  expect(r.sizes.body).toBe(35);
});

test("read doc names the other pages, and tools work on the page they are given", () => {
  const { engine, page, run } = setup();
  const text = (id: string, parentId: string, size: number) => {
    const ops = [{ op: "create", id, type: "text", parentId, text: id, props: { size } }];
    return run("apply_ops", { label: "t", ops });
  };
  expect(run("read_doc", {})).not.toHaveProperty("pages");
  const next = { op: "create", id: "tmp_two", type: "page", props: {} };
  const small = text("tmp_Small", page, 20) as { ids: Record<string, string> };
  const { ids } = run("apply_ops", { label: "t", ops: [next] }) as { ids: { tmp_two: string } };
  const two = ids.tmp_two;
  text("tmp_Fine print", "tmp_two", 20);
  text("tmp_Second", "tmp_two", 90);
  // the words of the others come by layer, so a change can reach them
  const first = ReadDocResult.parse(run("read_doc", {}));
  expect(first).toMatchObject({ pageId: page, pages: [{ id: page }, { id: two }] });
  expect(Object.values(first.pages![1]!.words!)).toEqual(["tmp_Second", "tmp_Fine print"]);
  expect(first.pages![0]).not.toHaveProperty("words");
  const second = ReadDocResult.parse(run("read_doc", { page: "tmp_two" }));
  expect(second.pages![0]!.words).toEqual({ [small.ids.tmp_Small!]: "tmp_Small" });
  expect(run("read_doc", { page: "nope" })).toMatchObject({ ok: false });
  run("add_element", { page: two, name: "star", x: 9, y: 9, w: 9, h: 9, color: "#c2410c" });
  expect(engine.store.childIds(page)).toHaveLength(1);
  expect(engine.store.childIds(two)).toHaveLength(3);
});

test("what the user has selected reaches the agent", () => {
  const { engine, page, run } = setup();
  const star = { name: "star", x: 9, y: 9, w: 9, h: 9, color: "#c2410c" };
  const { ids } = run("add_element", star) as { ids: { tmp_element: string } };
  engine.select([ids.tmp_element]);
  const doc = ReadDocResult.parse(run("read_doc", {}));
  expect(doc).toMatchObject({ pageId: page, selected: [ids.tmp_element] });
});

test("find elements answers occasion words with shapes and hints", () => {
  const { run } = setup();
  const r = run("find_elements", { query: "diwali lamp" }) as {
    shapes: { name: string; use: string }[];
  };
  expect(r.shapes.map((s) => s.name)).toContain("diya");
  expect(r.shapes[0]!.use.length).toBeGreaterThan(0);
});

test("add element places a named shape as one undo step and reports issues", () => {
  const { engine, run } = setup();
  const r = run("add_element", {
    name: "diya",
    x: 10,
    y: 400,
    w: 120,
    h: 120,
    color: "#e0a030",
  }) as {
    ok: boolean;
    ids: Record<string, string>;
    issues: { message: string }[];
  };
  expect(r.ok).toBe(true);
  expect(engine.store.get(r.ids.tmp_element!)?.type).toBe("path");
  expect(r.issues.some((i) => i.message.includes("Diya"))).toBe(true);
  engine.history.undo();
  expect(engine.store.get(r.ids.tmp_element!)).toBeUndefined();
  expect(
    run("add_element", { name: "unicorn", x: 0, y: 0, w: 10, h: 10, color: "#000000" }),
  ).toMatchObject({
    ok: false,
  });
});

test("add element places a drawing the host knows, painted or in the colour given", () => {
  const { engine, page } = setup();
  const drawing = (name: string) =>
    ({
      "floral corner": { asset: "/assets/library/svg/arture/floral-corner.svg" },
      "flower frame": { d: "M0 0h9v9Z", box: [1000, 1400] as [number, number] },
    })[name];
  const add = (name: string) => {
    const input = { name, x: 0, y: 0, w: 500, h: 500, color: "#c2410c", rotation: 90 };
    const r: unknown = runTool(engine, page, "add_element", input, { drawing });
    return engine.store.get((r as { ids: { tmp_element: string } }).ids.tmp_element);
  };
  expect(add("floral corner")).toMatchObject({ type: "image", rotation: 90, fit: "fit" });
  expect(add("flower frame")).toMatchObject({
    type: "path",
    viewBox: [1000, 1400],
    fills: [{ t: "solid", color: "#c2410c" }],
  });
});

test("apply ops returns the page's design issues", () => {
  const { page, run } = setup();
  const r = run("apply_ops", {
    label: "Add note",
    ops: [
      {
        op: "create",
        id: "tmp_t",
        type: "text",
        parentId: page,
        text: "Far away",
        props: { x: 3000, y: 100, w: 400 },
      },
    ],
  }) as { issues: { severity: string }[] };
  expect(r.issues.some((i) => i.severity === "error")).toBe(true);
});

test("apply palette recolours the page and rejects unknown ids", () => {
  const { engine, page, run } = setup();
  expect(run("apply_palette", { id: "night-navy" })).toMatchObject({ ok: true });
  expect(engine.store.get(page)).toMatchObject({ background: "#14213d" });
  expect(run("apply_palette", { id: "nope" })).toMatchObject({ ok: false });
  expect(run("apply_palette", { colors: ["#0f172a", "#38bdf8"] })).toMatchObject({ ok: true });
  expect(engine.store.get(page)).toMatchObject({ background: "#0f172a" });
  expect(run("apply_palette", { colors: ["blue"] })).toMatchObject({ ok: false });
  expect(run("apply_palette", {})).toMatchObject({ ok: false, error: /palette id/ });
});

test("apply fonts sets a pairing and rejects unknown ids", async () => {
  const { engine, page, run } = setup();
  (await drawing(TEMPLATES.find((t) => t.slug === "quote-card")!))(engine, page);
  expect(run("apply_fonts", { id: "luxe" })).toMatchObject({ ok: true });
  const fonts = engine.store.descendants(page).flatMap((id) => {
    const n = engine.store.get(id);
    return n?.type === "text" ? n.runs.map((r) => r.font) : [];
  });
  expect(fonts.length).toBeGreaterThan(0);
  for (const f of fonts) expect(["Playfair Display", "DM Sans"]).toContain(f);
  expect(run("apply_fonts", { id: "nope" })).toMatchObject({ ok: false });
});

test("skills load by id, plans show, and questions take the recommended answer headless", () => {
  const { run } = setup();
  expect(run("load_skill", { id: "poster" })).toMatchObject({ ok: true });
  expect((run("load_skill", { id: "poster" }) as { guide: string }).guide).toContain("HERO");
  expect(run("load_skill", { id: "nope" })).toMatchObject({ ok: false });
  expect(run("show_plan", { title: "Poster", steps: ["Layout", "Colours"] })).toEqual({
    ok: true,
    shown: true,
  });
  expect(run("show_plan", { title: "x", steps: ["one"] })).toMatchObject({ ok: false });
  expect(
    run("ask_user", {
      questions: [
        { q: "Which mood?", options: ["Bold", "Calm"], recommended: 1 },
        { q: "Which days?", kind: "many", options: ["Sat", "Sun"] },
        { q: "When?", kind: "date" },
      ],
    }),
  ).toEqual({
    ok: true,
    answers: [
      { q: "Which mood?", a: "Calm" },
      { q: "Which days?", a: ["Sat"] },
      { q: "When?", a: "you decide" },
    ],
  });
});

test("read doc lists the selection on this page", () => {
  const { engine, page, run } = setup();
  const r = applyOps(engine, {
    label: "x",
    ops: [{ op: "create", id: "tmp_a", type: "rect", parentId: page, props: { w: 10, h: 10 } }],
  });
  engine.select([r.ids.tmp_a!, "elsewhere"]);
  expect((run("read_doc", {}) as { selected: string[] }).selected).toEqual([r.ids.tmp_a]);
});

test("restyling an empty page is a no-op, not an error", () => {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080);
  const r = runTool(engine, page, "apply_fonts", { id: PAIRINGS[0]!.id }) as { ok: boolean };
  expect(r.ok).toBe(true);
});
