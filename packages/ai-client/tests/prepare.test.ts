import { Engine } from "@arture/engine";
import { expect, test } from "vitest";
import { type Host, runTool } from "../src";

// every glyph is half its font size wide
const ctx = {
  font: "",
  letterSpacing: "0px",
  measureText: (s: string) => ({
    width: s.length * Number.parseFloat(/([\d.]+)px/.exec(ctx.font)![1]!) * 0.5,
  }),
} as unknown as CanvasRenderingContext2D;

type Out = {
  ok: boolean;
  ids: Record<string, string>;
  errors: { index: number; message: string }[];
  texts?: Record<string, { size: number; w: number; h: number; lines: number }>;
};
function draw(ops: Record<string, unknown>[], host: Host = {}) {
  const engine = new Engine();
  const page = engine.addPage(1000, 1000);
  const out = runTool(
    engine,
    page,
    "apply_ops",
    {
      label: "t",
      ops: ops.map((o, i) => ({ op: "create", id: `tmp_${i}`, parentId: page, ...o })),
    },
    host,
  ) as Out;
  return { engine, page, out, node: (i: number) => engine.store.get(out.ids[`tmp_${i}`] ?? "") };
}

test("fit sizes the words to their box and the result says how big they came out", () => {
  const box = { x: 0, y: 0, w: 800, h: 900, lineHeight: 1, size: 20 };
  const { out, node } = draw([{ type: "text", props: { ...box, text: "LOUD", fit: true } }], {
    measure: ctx,
  });
  expect(out.errors).toEqual([]);
  // four glyphs of half their size span 800 at 400
  expect(node(0)).toMatchObject({ runs: [{ size: 400 }] });
  expect(Object.values(out.texts!)).toEqual([{ size: 400, w: 800, h: 400, lines: 1 }]);
});

test("fit keeps to the height when that is the tighter side", () => {
  const { node } = draw(
    [
      {
        type: "text",
        props: { w: 800, h: 100, lineHeight: 1, size: 20, text: "A\\nB", fit: true },
      },
    ],
    { measure: ctx },
  );
  // the doubly escaped break is a real one: two lines of 50
  expect(node(0)).toMatchObject({ runs: [{ text: "A\nB", size: 50 }] });
});

test("photos go in by the id the agent was shown, and an unknown id says so", () => {
  const photo = (id: string) => (id === "unsplash-a1" ? "https://x.test/a.jpg" : undefined);
  const { out, node } = draw(
    [
      { type: "image", props: { w: 100, h: 100, asset: "photo:unsplash-a1", mask: "arch" } },
      { type: "image", props: { w: 100, h: 100, asset: "photo:made-up" } },
      { type: "image", props: { w: 100, h: 100, asset: "unsplash-a1", mask: "no such thing" } },
      { type: "image", props: { w: 100, h: 100, image: "asset:unsplash-a1" } },
    ],
    { photo },
  );
  expect(node(0)).toMatchObject({ asset: "https://x.test/a.jpg", fit: "crop" });
  expect(node(3)).toMatchObject({ asset: "https://x.test/a.jpg" });
  expect((node(0) as { mask: string }).mask).toMatch(/^M/);
  expect(out.errors.map((e) => [e.index, e.message.split(";")[0]])).toEqual([
    [1, 'no photo "photo:made-up"'],
    [2, 'no shape "no such thing" to mask with'],
  ]);
});
