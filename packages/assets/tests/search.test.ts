import { describe, expect, it } from "vitest";
import { entries, type Library, type Related, search } from "../src";

const lib: Library = {
  v: 1,
  sets: [
    { id: "tabler", name: "Tabler", licence: "MIT", kind: "icon", vb: 24 },
    { id: "fluent-emoji-flat", name: "Fluent", licence: "MIT", kind: "sticker", vb: 32 },
  ],
  items: [
    ["heart", 0, 0, 0],
    ["heart-filled", 0, 1, 0],
    ["heart-broken", 0, 0, 0],
    ["home", 0, 0, 0],
    ["house-door", 0, 0, 1],
    ["red-heart", 1, 2, -1],
    ["sparkling-heart", 1, 2, -1],
    ["rocket", 0, 0, 1],
    ["rocket-off", 0, 0, 1],
    ["money-bag", 1, 2, -1],
  ],
  tags: { rocket: "launch startup space", "money bag": "rich bank" },
};
const all = entries(lib);

describe("search", () => {
  it("ranks exact names first, shapes before icons", () => {
    expect(
      search(all, "heart")
        .hits.slice(0, 2)
        .map((h) => h.id),
    ).toEqual(["shape:heart", "tabler:heart"]);
  });

  it("matches synonyms and prefixes", () => {
    const ids = search(all, "love").hits.map((h) => h.id);
    expect(ids).toContain("shape:heart");
    expect(ids).toContain("fluent-emoji-flat:red-heart");
    expect(search(all, "hou").hits[0]?.id).toBe("tabler:house-door");
  });

  it("puts what matches every word above what matches some", () => {
    expect(search(all, "heart broken").hits[0]?.id).toBe("tabler:heart-broken");
    expect(search(all, "heart broken", { sure: true }).hits).toHaveLength(1);
  });

  it("finds an idea by its designers' tags, whole words or as they are typed", () => {
    for (const q of ["startup", "startups", "laun"])
      expect(search(all, q, { kind: "icon" }).hits[0]?.id, q).toBe("tabler:rocket");
  });

  it("adds a semantic answer below the sure matches and never moves them", () => {
    const related: Related = {
      ideas: [
        ["money bag", 0.5],
        ["home", 0.1],
      ],
      shapes: [["tag", 0.4]],
    };
    const before = search(all, "heart", { sure: true }).hits;
    const after = search(all, "heart", { related }).hits.map((h) => h.id);
    expect(after.slice(0, before.length)).toEqual(before.map((h) => h.id));
    expect(after.slice(before.length)).toEqual(["fluent-emoji-flat:money-bag", "shape:tag"]);
  });

  it("filters by kind and style", () => {
    expect(search(all, "heart", { kind: "sticker" }).hits.every((h) => h.kind === "sticker")).toBe(
      true,
    );
    expect(search(all, "heart", { style: "fill" }).hits.map((h) => h.id)).toContain(
      "tabler:heart-filled",
    );
  });

  it("lists shapes as well as the library rows", () => {
    expect(entries(lib).length).toBeGreaterThan(lib.items.length);
  });
});

describe("occasion words", () => {
  const lib: Library = {
    v: 1,
    sets: [
      {
        id: "fluent-emoji-flat",
        name: "Fluent",
        licence: "MIT",
        kind: "sticker",
        vb: 32,
        cats: ["food drink", "objects"],
      },
    ],
    items: [
      ["diya-lamp", 0, 2, -1, 1],
      ["curry-rice", 0, 2, -1, 0],
    ],
  };
  const all = entries(lib);
  const ids = (q: string) => search(all, q).hits.map((h) => h.id);

  it("find indian motifs and stickers by occasion", () => {
    expect(ids("diwali")).toEqual(
      expect.arrayContaining(["shape:diya", "fluent-emoji-flat:diya-lamp"]),
    );
    expect(ids("wedding")).toContain("shape:kalash");
    expect(ids("eid")).toContain("shape:crescent moon");
  });

  it("match shape categories and sticker groups", () => {
    expect(ids("divider").length).toBeGreaterThanOrEqual(4);
    expect(ids("drink")).toEqual(["fluent-emoji-flat:curry-rice"]);
  });
});
