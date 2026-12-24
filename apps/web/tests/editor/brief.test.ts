import { expect, it } from "vitest";
import { barePrice, nameFor, subject, wantsCutout, wantsOptions } from "../../src/editor/ask/brief";

it("a request for options is recognised and reaches each designer as one piece", () => {
  for (const [ask, brief] of [
    ["Three options for a jazz night poster", "a jazz night poster"],
    ["give me some ideas for my bakery's menu", "my bakery's menu"],
    ["Can you show me 3 different versions of a launch banner, dark", "a launch banner, dark"],
    ["Options: summer sale flyer", "summer sale flyer"],
  ] as const) {
    expect(wantsOptions(ask)).toBe(true);
    expect(subject(ask)).toBe(brief);
  }
  expect(wantsOptions("Make the title bigger")).toBe(false);
  expect(subject("A poster with two options for lunch")).toBe(
    "A poster with two options for lunch",
  );
});

it("names a new design after what was asked for", () => {
  for (const [ask, name] of [
    ["Poster for a used book fair, Saturday 11 to 5", "Poster for a used book fair"],
    ["Menu board for Corner Coffee: espresso 3, flat white 4", "Menu board for Corner Coffee"],
    ["design me a jazz night flyer. Dark please", "Jazz night flyer"],
    ["Show me options for a morning yoga class poster", "A morning yoga class poster"],
    [
      "Instagram story: fresh sourdough every morning from 7 at the corner shop",
      "Instagram story: fresh sourdough every morning",
    ],
  ] as const)
    expect(nameFor(ask)).toBe(name);
});

it("hears when a photo should lose its background", () => {
  for (const ask of [
    "Cut the shoe out of its photo and set it over huge type",
    "a post with a plant cut-out",
    "one plant with its background removed",
    "remove the white background from the mug",
    "Our chair, without its background, on yellow",
  ])
    expect(wantsCutout(ask)).toBe(true);
  for (const ask of ["Make the background blue", "A poster about cutting costs", "a flyer"])
    expect(wantsCutout(ask)).toBe(false);
});

it("misses the currency of a price that was asked for", () => {
  const ask = "Ad for a mug, 18 dollars, by Clay House";
  expect(barePrice(ask, "18 Clay House")).toBe("18");
  for (const said of ["$18 Clay House", "$ 18", "18 dollars", "Clay House", "1800 mugs"])
    expect(barePrice(ask, said)).toBeUndefined();
  expect(barePrice("A poster for 18 May", "18 May")).toBeUndefined();
});
