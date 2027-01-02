import { describe, expect, it } from "vitest";
import { applyOps, Engine, lint } from "../src";

type Props = Record<string, unknown>;
const run = (text: string, size: number, color = "#111111", font = "Geist") => ({
  text,
  font,
  weight: 400,
  size,
  color,
});

function page(items: [string, Props][]) {
  const engine = new Engine();
  const id = engine.addPage(1080, 1080, "#ffffff");
  applyOps(engine, {
    label: "t",
    ops: items.map(([type, props], i) => ({
      op: "create" as const,
      id: `tmp_${i}`,
      type: type as "text",
      parentId: id,
      props,
    })),
  });
  return { engine, id };
}
const kinds = (p: ReturnType<typeof page>, ctx?: CanvasRenderingContext2D) =>
  lint(p.engine.store, p.id, ctx).map((i) => i.kind);

// every glyph is half its font size wide
function fakeCtx() {
  const ctx = {
    font: "",
    letterSpacing: "0px",
    measureText: (s: string) => ({
      width: s.length * Number.parseFloat(/(\d+)px/.exec(ctx.font)![1]!) * 0.5,
    }),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe("lint", () => {
  it("passes a calm layout", () => {
    const p = page([
      ["text", { x: 100, y: 100, w: 880, h: 160, runs: [run("Diwali sale", 120)] }],
      ["text", { x: 100, y: 300, w: 880, h: 60, runs: [run("Sweets from ₹199", 40)] }],
      ["text", { x: 100, y: 900, w: 880, h: 50, runs: [run("Open 9 to 9", 32)] }],
    ]);
    expect(kinds(p, fakeCtx())).toEqual([]);
  });

  it("does not guess the contrast of text over a photo, even under a scrim", () => {
    const photo = { x: 0, y: 0, w: 1080, h: 1080, asset: "https://x.test/a.jpg" };
    const title = { x: 100, y: 880, w: 880, h: 60, runs: [run("Late set", 60, "#ffffff")] };
    expect(
      kinds(
        page([
          ["image", photo],
          ["text", title],
        ]),
      ),
    ).not.toContain("low_contrast");
    const scrim = { x: 0, y: 700, w: 1080, h: 380, fill: "#000000", opacity: 0.5 };
    const p = page([
      ["image", photo],
      ["rect", scrim],
      ["text", title],
    ]);
    expect(kinds(p)).not.toContain("low_contrast");
  });

  it("lets text run behind a cut-out, but not behind a photo", () => {
    const over = (asset: string) =>
      kinds(
        page([
          ["text", { x: 100, y: 400, w: 880, h: 160, runs: [run("SUMMER", 120)] }],
          ["image", { x: 200, y: 200, w: 700, h: 700, asset }],
        ]),
        fakeCtx(),
      );
    expect(over("https://x.test/a.jpg")).toContain("covered");
    expect(over("https://x.test/e_background_removal/a.webp")).not.toContain("covered");
  });

  it("judges text on a gradient by the gradient, not by the page", () => {
    const g = (a: string, b: string) => ({
      x: 0,
      y: 0,
      w: 1080,
      h: 1080,
      fills: [
        {
          t: "linear",
          angle: 180,
          stops: [
            { o: 0, c: a },
            { o: 1, c: b },
          ],
        },
      ],
    });
    const title = { x: 100, y: 500, w: 880, h: 60, runs: [run("Late set", 60, "#ffffff")] };
    const dark = page([
      ["rect", g("#101020", "#302060")],
      ["text", title],
    ]);
    expect(kinds(dark)).not.toContain("low_contrast");
    const light = page([
      ["rect", g("#ffe9d0", "#ffd0e0")],
      ["text", title],
    ]);
    expect(kinds(light)).toContain("low_contrast");
  });

  it("reads only the top one of letters stacked to look deep", () => {
    const words = (x: number, color: string) => ({
      ...{ x, y: 400 + x / 10, w: 880, h: 200, runs: [run("SALE", 160, color)] },
    });
    const stack = [
      ["rect", { x: 0, y: 0, w: 1080, h: 1080, fills: [{ t: "solid", color: "#7a1434" }] }],
      ["text", words(112, "#6d0838")],
      ["text", words(106, "#6d0838")],
      ["text", words(100, "#ffd23f")],
    ] as Parameters<typeof page>[0];
    expect(kinds(page(stack))).toEqual([]);
    expect(kinds(page(stack.slice(0, 3)))).toContain("low_contrast");
  });

  it("judges contrast against the shape behind the text", () => {
    const p = page([
      ["rect", { x: 0, y: 800, w: 1080, h: 280, fills: [{ t: "solid", color: "#111111" }] }],
      ["text", { x: 100, y: 880, w: 880, h: 60, runs: [run("Call now", 40, "#222222")] }],
    ]);
    expect(kinds(p)).toContain("low_contrast");
  });

  it("skips faint decorative text and flags shapes hugging an edge", () => {
    const p = page([
      ["text", { x: 600, y: 0, w: 480, h: 400, opacity: 0.12, runs: [run("12", 340, "#000000")] }],
      ["rect", { x: 12, y: 300, w: 200, h: 200, fills: [{ t: "solid", color: "#e84a2c" }] }],
    ]);
    expect(kinds(p)).toEqual(["tight_margin"]);
  });

  it("finds overflow and a lone last word when it can measure", () => {
    const p = page([
      ["text", { x: 100, y: 100, w: 500, h: 60, runs: [run("A very long headline indeed", 60)] }],
      ["text", { x: 100, y: 400, w: 430, h: 200, runs: [run("one two three four five", 40)] }],
    ]);
    expect(kinds(p, fakeCtx())).toEqual(expect.arrayContaining(["overflow", "orphan"]));
  });

  it("counts fonts and checks hierarchy", () => {
    const fonts = ["A", "B", "C", "D"];
    const p = page(
      fonts.map((f, i) => [
        "text",
        { x: 100, y: 100 + i * 200, w: 880, h: 60, runs: [run(f, 40, "#111111", f)] },
      ]),
    );
    expect(kinds(p)).toEqual(expect.arrayContaining(["too_many_fonts", "weak_hierarchy"]));
  });

  const dark = [{ t: "solid", color: "#101010" }];
  const white = (props: Props) => ({
    w: 400,
    h: 60,
    runs: [run("Doors at nine", 48, "#ffffff")],
    ...props,
  });

  it("reads the colour under type on a turned shape", () => {
    // upright it would miss the words; turned a quarter it runs behind all of them
    const band = { x: 440, y: 340, w: 200, h: 700, rotation: 90, fills: dark };
    const p = page([
      ["rect", band],
      ["text", white({ x: 340, y: 660 })],
    ]);
    expect(kinds(p, fakeCtx())).not.toContain("low_contrast");
  });

  it("does not judge type on the ragged part of a drawn shape", () => {
    const hill = {
      x: 0,
      y: 500,
      w: 1080,
      h: 580,
      viewBox: [100, 100],
      d: "M0 0 L100 0 L100 100 L0 100 Z",
      fills: dark,
    };
    const p = page([
      ["path", hill],
      ["text", white({ x: 60, y: 560 })],
    ]);
    expect(kinds(p, fakeCtx())).not.toContain("low_contrast");
  });

  it("notices a shape over words and a rule through them", () => {
    const words = (y: number) => ({ x: 100, y, w: 600, h: 80, runs: [run("Friday nine", 80)] });
    const over = page([
      ["text", words(100)],
      ["rect", { x: 100, y: 90, w: 200, h: 100, fills: dark }],
    ]);
    expect(kinds(over, fakeCtx())).toContain("covered");
    const rule = page([
      ["rect", { x: 100, y: 145, w: 800, h: 4, fills: dark }],
      ["text", words(100)],
    ]);
    expect(kinds(rule, fakeCtx())).toContain("covered");
    const under = page([
      ["rect", { x: 100, y: 230, w: 800, h: 4, fills: dark }],
      ["text", words(100)],
    ]);
    expect(kinds(under, fakeCtx())).not.toContain("covered");
    const bar = (x: number) =>
      page([
        ["rect", { x, y: 60, w: 8, h: 600, fills: dark }],
        ["text", words(100)],
      ]);
    expect(kinds(bar(98), fakeCtx())).toContain("covered");
    const struck = (text: string) => {
      const p = page([
        ["text", { x: 100, y: 100, w: 600, h: 80, runs: [run(text, 80)] }],
        ["rect", { x: 100, y: 145, w: 800, h: 4, fills: dark }],
      ]);
      return lint(p.engine.store, p.id, fakeCtx()).find((i) => i.kind === "covered")?.severity;
    };
    expect([struck("Friday nine"), struck("$49")]).toEqual(["error", "warn"]);
    expect(kinds(bar(80), fakeCtx())).not.toContain("covered");
  });

  it("sees type that runs from paper onto a dark shape", () => {
    const disc = { x: 0, y: 300, w: 400, h: 400, fills: dark };
    const p = page([
      ["ellipse", disc],
      ["text", { x: 340, y: 470, w: 700, h: 60, runs: [run("Saturday 24 May, 10 to 5", 48)] }],
    ]);
    const [issue] = lint(p.engine.store, p.id, fakeCtx()).filter((i) => i.kind === "low_contrast");
    expect(issue?.message).toContain("part of");
  });

  it("sends back a line that is on the page twice", () => {
    const line = (y: number, text: string): Parameters<typeof page>[0][number] => [
      "text",
      { x: 100, y, w: 800, h: 60, runs: [run(text, 48)] },
    ];
    const twice = page([line(100, "Every Thursday at dusk"), line(700, "EVERY THURSDAY, AT DUSK")]);
    expect(kinds(twice, fakeCtx())).toContain("repeated");
    const pattern = page([1, 2, 3, 4].map((i) => line(i * 150, "all night long")));
    expect(kinds(pattern, fakeCtx())).not.toContain("repeated");
  });

  it("minds what sits over small type more than over a huge headline", () => {
    const over = (size: number) => {
      const box = { x: 100, y: 100, w: 800, h: size * 1.2 };
      const p = page([
        ["text", { ...box, runs: [run("Every Thursday", size)] }],
        ["ellipse", { ...box, w: 160, fills: dark }],
      ]);
      return lint(p.engine.store, p.id, fakeCtx()).find((i) => i.kind === "covered")?.severity;
    };
    expect(over(40)).toBe("error");
    expect(over(110)).toBe("warn");
  });

  it("lets tight lines share a box but not their letters", () => {
    const stack = (gap: number) => {
      const line = (y: number, text: string): Parameters<typeof page>[0][number] => [
        "text",
        { x: 100, y, w: 800, h: 200, runs: [run(text, 180)] },
      ];
      const p = page([line(100, "YOGA"), line(100 + gap, "PARK")]);
      return lint(p.engine.store, p.id, fakeCtx()).find((i) => i.kind === "text_overlap")?.severity;
    };
    expect(stack(150)).toBe("warn");
    expect(stack(90)).toBe("error");
  });

  it("finds a pale panel that holds nothing", () => {
    const box = (y: number, color: string): Parameters<typeof page>[0][number] => [
      "rect",
      { x: 100, y, w: 800, h: 160, fills: [{ t: "solid", color }] },
    ];
    const p = page([
      box(100, "#f0f0f0"),
      box(400, "#f0f0f0"),
      ["text", { x: 140, y: 440, w: 600, h: 80, runs: [run("In here", 60)] }],
      // a strong bar is a shape in its own right
      box(700, "#d02020"),
    ]);
    const found = lint(p.engine.store, p.id).filter((i) => i.kind === "empty_box");
    expect(found.map((i) => i.id)).toEqual([p.engine.store.childIds(p.id)[0]]);
  });

  it("notices a page left bare at one end for more than a third", () => {
    const lines = (...ys: number[]): Parameters<typeof page>[0] =>
      ys.map((y) => ["text", { x: 100, y, w: 700, h: 100, runs: [run(`Line ${y}`, 80)] }]);
    expect(kinds(page(lines(80, 220, 360)))).toContain("bare");
    expect(kinds(page(lines(80, 220, 840)))).not.toContain("bare");
    // one title on a new page is a start, not an unfinished design
    expect(kinds(page(lines(80)))).not.toContain("bare");
  });
});
