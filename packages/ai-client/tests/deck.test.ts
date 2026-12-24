import { contrast } from "@arture/engine";
import { expect, test } from "vitest";
import { DeckLook, mendSlide, type Slide, SlideBrief, slidesIn } from "../src/deck";
import { houseLook } from "../src/deck-house";
import { KINDS, layoutsOf, SLIDE_KINDS } from "../src/deck-kinds";
import { inkOn, mendLook } from "../src/deck-look";
import { arrange, grounds, groundUnder, shuffled } from "../src/deck-order";

const slide = (p: Partial<Slide>): Slide => ({
  title: "Rent eats half of a cook's pay",
  message: "m",
  kind: "statement",
  layout: "",
  facts: [],
  chart: { form: "none", unit: "", labels: [], series: [] },
  picture: "",
  photo: "",
  sample: false,
  notes: "",
  ...p,
});
const data = (form: Slide["chart"]["form"], values: number[], labels = values.map(String)) => ({
  form,
  unit: "%",
  labels,
  series: [{ name: "a", values }],
});
const shape = (s: Slide) => layoutsOf(s.kind)[s.layout]!.shape;

test("the number of slides is read from the words of the brief", () => {
  expect(slidesIn("A ten slide deck about bees")).toBe(10);
  expect(slidesIn("12 slides on coffee")).toBe(12);
  expect(slidesIn("a 6-slide investor deck")).toBe(6);
  expect(slidesIn("five short slides")).toBe(5);
  expect(slidesIn("90 slides")).toBe(20);
  expect(slidesIn("a deck about one slide rule")).toBeUndefined();
  expect(slidesIn("a deck for 300 people")).toBeUndefined();
});

test("a deck begins with its cover and ends with its closing, whatever the model says", () => {
  const all = [slide({}), slide({ kind: "cover" }), slide({ kind: "closing" }), slide({})];
  expect(all.map((s, i) => mendSlide(s, i, 4).kind)).toEqual([
    "cover",
    "statement",
    "statement",
    "closing",
  ]);
});

test("a chart keeps only numbers that can be drawn as they are", () => {
  const mend = (p: Partial<Slide>) => mendSlide(slide({ kind: "chart", ...p }), 1, 5);
  expect(mend({ chart: data("donut", [40, 60]) }).chart.form).toBe("donut");
  expect(mend({ chart: data("donut", [40, -60]) }).chart.form).toBe("columns");
  expect(mend({ chart: data("line", [4, 6]) }).chart.form).toBe("columns");
  // a value too few cannot be told apart from a wrong one, so the chart goes
  const odd = mend({ chart: data("columns", [1, 2, 3], ["a", "b"]), facts: ["a", "b", "c"] });
  expect([odd.kind, odd.chart.form]).toEqual(["points", "none"]);
  expect(mendSlide(slide({ chart: data("line", [1, 2, 3]) }), 1, 5).chart.form).toBe("none");
});

test("two neighbours never have their weight in the same place", () => {
  const kinds = SLIDE_KINDS.filter((k) => k !== "cover" && k !== "closing");
  // every kind beside every other and beside itself, with and without a photo
  for (const photo of ["", "a market at dawn"])
    for (const a of kinds)
      for (const b of kinds) {
        const deck = arrange([
          slide({ kind: "cover", photo }),
          ...[a, b, a, b].map((kind) => slide({ kind, photo })),
        ]);
        for (const [i, s] of deck.entries())
          if (i) expect(shape(s), `${a} ${b}`).not.toBe(shape(deck[i - 1]!));
      }
});

test("a wished layout stays when it can, and one that needs a photo waits for one", () => {
  const [, kept] = arrange([slide({ kind: "cover" }), slide({ kind: "chart", layout: "ground" })]);
  expect(kept!.layout).toBe("ground");
  const [dry] = arrange([slide({ kind: "cover", layout: "horizon" })]);
  expect(KINDS.cover.layouts[dry!.layout as "giant"]).not.toHaveProperty("photo");
});

test("shuffling a slide goes through its layouts and keeps the words", () => {
  const deck = arrange(
    ["cover", "timeline", "chart"].map((kind) => slide({ kind: kind as "chart" })),
  );
  const seen = [deck[1]!.layout];
  for (let i = 0; i < 2; i++) {
    deck[1] = shuffled(deck, 1);
    expect(deck[1].layout).not.toBe(seen.at(-1));
    expect(deck[1].title).toBe(deck[0]!.title);
    expect(shape(deck[1])).not.toBe(shape(deck[2]!));
    seen.push(deck[1].layout);
  }
});

test("one colour owns most of a deck, and no two neighbours break away from it", () => {
  const kinds = "cover statement chart number points quote timeline statement process closing";
  const deck = arrange(kinds.split(" ").map((kind) => slide({ kind: kind as "chart" })));
  const all = grounds(deck);
  expect(all.filter((g) => g === "ground").length).toBeGreaterThan(3);
  expect(all.filter((g) => g === "accent")).toHaveLength(1);
  for (const [i, g] of all.entries()) if (g === "second") expect(all[i - 1]).not.toBe("second");
});

test("a short deck breaks its colour once where it can be seen", () => {
  const deck = [
    slide({ kind: "cover", photo: "sea", layout: "horizon" }),
    slide({ kind: "picture", photo: "lens", layout: "cutout" }),
    slide({ kind: "process", layout: "drawing" }),
    slide({ kind: "comparison", layout: "halves" }),
    slide({ kind: "closing", photo: "sea", layout: "echo" }),
  ];
  const seen = grounds(deck).slice(1, 4);
  expect(seen.filter((g) => g === "second")).toHaveLength(1);
});

test("a photo that fills a slide has the darker ground under it", () => {
  const look = houseLook();
  const { colours } = look;
  const over = (ground: string, second: string, more: object) => {
    const l = { ...look, colours: { ...colours, ground, second } };
    return groundUnder(slide({ layout: "scene", photo: "sea", ...more }), l, "ground");
  };
  expect(over("#f4f0e0", "#101820", {})).toBe("second");
  expect(over("#101820", "#f4f0e0", {})).toBe("ground");
  expect(over("#f4f0e0", "#101820", { photo: "" })).toBe("ground");
  expect(over("#f4f0e0", "#101820", { layout: "wall" })).toBe("ground");
});

test("every look can be read on each of its grounds", () => {
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    const look = houseLook(seen);
    seen.push(`${look.name}: ${look.idea}`);
    expect(DeckLook.safeParse(look).success).toBe(true);
    for (const g of ["ground", "second", "accent"] as const)
      expect(contrast(inkOn(look, g), look.colours[g])).toBeGreaterThan(4.4);
  }
  expect(new Set(seen).size).toBe(3);
  const pale = houseLook();
  const mended = mendLook({ ...pale, colours: { ...pale.colours, ink: "#e8e4d8" }, margin: 4 });
  expect(contrast(mended.colours.ink, pale.colours.ground)).toBeGreaterThan(7);
  expect(mended.margin).toBe(80);
});

test("what stays with a page is enough to make its slide again", () => {
  const brief = {
    deck: { title: "Bees", audience: "a town" },
    look: houseLook(),
    slide: slide({}),
    ground: "second",
  };
  expect(SlideBrief.safeParse(JSON.parse(JSON.stringify(brief))).success).toBe(true);
});
