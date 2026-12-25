import { houseLook, Slide } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { lastWord } from "../../../src/editor/ask/deck/last-word";
import { slideRequest } from "../../../src/editor/ask/deck/slide-request";
import {
  briefOf,
  briefsOf,
  numbered,
  pagesFor,
  renumber,
  slidesOf,
  unmade,
} from "../../../src/editor/ask/deck/slides";

const slide = (title: string, more: object = {}) =>
  Slide.parse({
    title,
    message: "It is so.",
    kind: "statement",
    layout: "",
    facts: [],
    chart: { form: "none", unit: "", labels: [], series: [] },
    picture: "",
    photo: "",
    sample: false,
    notes: `Say ${title}`,
    ...more,
  });
const plan = (n: number) => ({
  title: "Bees",
  audience: "Neighbours",
  look: houseLook([]),
  slides: Array.from({ length: n }, (_, i) => slide(`Slide ${i + 1}`)),
});

describe("pages for a deck", () => {
  const make = (n: number) => {
    const engine = new Engine();
    const open = engine.addPage(1080, 1080, "#ffffff");
    const briefs = briefsOf(plan(n)).map((brief) => ({ brief }));
    return { engine, open, pages: pagesFor(engine, briefs, open) };
  };

  it("takes the empty page for the first slide and is one undo step", () => {
    const { engine, open, pages } = make(4);
    expect(pages[0]).toBe(open);
    expect(engine.store.pages().map((p) => [p.w, p.h])).toEqual(Array(4).fill([1920, 1080]));
    expect(engine.store.pages().map((p) => p.notes)).toEqual(
      [1, 2, 3, 4].map((n) => `Say Slide ${n}`),
    );
    engine.history.undo();
    expect(engine.store.pages()).toHaveLength(1);
    expect(engine.store.get(open)).toMatchObject({ w: 1080, h: 1080 });
  });

  it("keeps the brief of every slide with its page, through a save", () => {
    const { engine, pages } = make(3);
    const again = new Engine();
    Y.applyUpdate(again.ydoc, Y.encodeStateAsUpdate(engine.ydoc));
    expect(briefOf(again, pages[1]!)?.slide.title).toBe("Slide 2");
    expect(slidesOf(again)).toHaveLength(3);
    expect(unmade(again).map((s) => s.id)).toEqual(pages);
  });

  it("no two neighbours are laid out alike", () => {
    const shapes = briefsOf(plan(9)).map((b) => `${b.slide.kind} ${b.slide.layout}`);
    for (const [i, s] of shapes.entries()) if (i) expect(s).not.toBe(shapes[i - 1]);
  });

  it("leaves out a slide nobody wrote anything for", () => {
    const p = plan(3);
    p.slides.splice(1, 0, slide(" "));
    expect(briefsOf(p).map((b) => b.slide.title)).toEqual(["Slide 1", "Slide 2", "Slide 3"]);
  });

  it("page numbers follow the order, and undo does not see it", () => {
    const { engine, pages } = make(3);
    const number = (page: string, text: string) => {
      const at = { x: 0, y: 0, w: 10, h: 10, rotation: 0, opacity: 1, visible: true };
      const id = engine.newId();
      const run = { text, font: "Inter", weight: 400, size: 24, color: "#000000" };
      engine.transact(() =>
        engine.writeNode({
          type: "text",
          id,
          parentId: page,
          index: engine.indexFor(page),
          name: "Page number",
          role: numbered,
          ...at,
          locked: false,
          runs: [run],
          align: "left",
          valign: "top",
          lineHeight: 1,
          autoSize: "fixed",
          sizingW: "fixed",
          sizingH: "fixed",
        } as Parameters<Engine["writeNode"]>[0]),
      );
      return id;
    };
    const ids = [number(pages[1]!, "2"), number(pages[2]!, "3")];
    engine.removePage(pages[0]!);
    renumber(engine);
    const texts = () =>
      ids.map((id) => {
        const n = engine.store.get(id);
        return n?.type === "text" && n.runs[0]!.text;
      });
    expect(texts()).toEqual(["1", "2"]);
    engine.history.undo();
    expect(engine.store.pages()).toHaveLength(3);
    renumber(engine);
    expect(texts()).toEqual(["2", "3"]);
  });
});

it.each([
  ["Redo slide 3", { what: "redo", n: 3 }],
  ["redo this slide", { what: "redo", n: undefined }],
  ["Another layout for slide 3", { what: "layout", n: 3 }],
  ["give me a different layout for this slide please", { what: "layout", n: undefined }],
  ["try slide 12 another layout", { what: "layout", n: 12 }],
  ["Shuffle slide 4", { what: "layout", n: 4 }],
  [
    "Rewrite slide 2: shorter, for children",
    { what: "rewrite", n: 2, wish: "shorter, for children" },
  ],
])("%s", (text, wish) => expect(slideRequest(text)).toEqual(wish));

it.each(["Make the title on slide 3 bigger", "Add a slide about prices", "Delete slide 2", "Redo"])(
  "%s goes to the normal agent",
  (text) => expect(slideRequest(text)).toBeNull(),
);

it("says at the end which figures are stand-ins", () => {
  const { slides } = plan(4);
  const with2 = slides.map((s, i) => ({ ...s, sample: i > 1 }));
  expect(lastWord({ title: "Bees", slides }, "")).not.toContain("figures");
  expect(lastWord({ title: "Bees", slides: with2 }, "")).toContain("slides 3 and 4 are examples");
});

it("says which figures nobody gave it", () => {
  const { slides } = plan(4);
  const facts = [["1,200 hives"], ["3 steps"], ["1923: First hive"], ["40 percent"]];
  const all = slides.map((s, i) => ({ ...s, facts: facts[i]! }));
  const asked = "Bees, we have 1200 hives";
  expect(lastWord({ title: "Bees", slides: all }, asked)).toContain("figures on slides 3 and 4");
  expect(lastWord({ title: "Bees", slides: all }, `${asked}, 40% since 1923.`)).not.toContain(
    "figures",
  );
});
