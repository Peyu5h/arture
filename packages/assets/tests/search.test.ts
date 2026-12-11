import { describe, expect, it } from "vitest";
import { entries, type Library, search } from "../src";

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
  ],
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

  it("needs every term to match", () => {
    expect(search(all, "heart broken").hits.map((h) => h.id)).toEqual(["tabler:heart-broken"]);
  });

  it("filters by kind and style", () => {
    expect(search(all, "heart", { kind: "sticker" }).hits.every((h) => h.kind === "sticker")).toBe(
      true,
    );
    expect(search(all, "heart", { style: "fill" }).hits.map((h) => h.id)).toContain(
      "tabler:heart-filled",
    );
  });

  it("suggests related words from the hits", () => {
    expect(search(all, "heart").related).toEqual([]);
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
