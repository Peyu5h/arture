import { describe, expect, it } from "vitest";
import { build, type Index, search } from "../src";

const index = build(
  [
    {
      id: "jazz",
      fields: { title: "Late-night jazz", tags: ["music", "gig", "poster"], look: "retro" },
      facets: { format: "poster", colour: ["red", "black"] },
    },
    {
      id: "party",
      fields: {
        title: "Dinosaur party",
        tags: ["birthday", "invitation", "kids"],
        look: "playful",
      },
      facets: { format: "invite", colour: ["green"] },
    },
    {
      id: "sale",
      fields: { title: "Weekend sale", tags: ["offer", "shop", "poster"], look: "bold" },
      facets: { format: "poster", colour: ["red"] },
    },
    {
      id: "video",
      fields: { title: "Budget setup", tags: ["thumbnail", "back to school"], look: "bold" },
      facets: { format: "thumbnail", colour: ["blue"] },
    },
    {
      id: "cafe",
      fields: { title: "Café menu", tags: ["food", "new", "year round"], look: "quiet" },
      facets: { format: "a4", colour: ["brown"] },
    },
  ],
  { title: 8, tags: 5, look: 2 },
  { bday: ["birthday"], discount: ["offer", "sale"], "save the date": ["invitation"] },
);
const ids = (q: string, options = {}) => search(index, q, options).hits.map((h) => h.id);

describe("search", () => {
  it("weighs a title above a tag and says which fields matched", () => {
    const { hits } = search(index, "sale");
    expect(hits[0]).toMatchObject({ id: "sale", matched: ["title"] });
    expect(search(index, "poster").hits[0]!.matched).toEqual(["tags"]);
  });

  it("answers as a word is typed, in every form and with accents or without", () => {
    for (const q of ["bir", "birthd", "Birthdays", "invite", "invitations", "inviting"])
      expect(ids(q)[0], q).toBe("party");
    for (const q of ["cafe", "CAFÉ", "menus"]) expect(ids(q)[0], q).toBe("cafe");
  });

  it("forgives a slip of the finger", () => {
    for (const [q, id] of [
      ["brithday", "party"],
      ["dinasour", "party"],
      ["birtday invtation", "party"],
      ["thumbnial", "video"],
      ["jaz", "jazz"],
      ["hpone", undefined],
    ] as const)
      expect(ids(q)[0], q).toBe(id);
  });

  it("follows synonyms, of a word, of a phrase and of a slip", () => {
    expect(ids("bday")).toEqual(["party"]);
    expect(ids("discuont")).toEqual(["sale"]);
    expect(ids("save the date")).toEqual(["party"]);
    expect(ids("thumb nail")).toEqual(["video"]);
  });

  it("puts what answers every word first and counts it", () => {
    const { hits, sure } = search(index, "a poster with a jazz night");
    expect(hits[0]!.id).toBe("jazz");
    expect(sure).toBe(1);
  });

  it("is not sure of anything when a word is unknown", () => {
    const { hits, sure } = search(index, "poster for a plumber");
    expect(sure).toBe(0);
    expect(hits.map((h) => h.id)).toEqual(["jazz", "sale"]);
    expect(search(index, "lost dog").total).toBe(0);
  });

  it("holds quoted words together, inside one entry of a list", () => {
    expect(ids('"back to school"')).toEqual(["video"]);
    expect(ids('"new year"')).toEqual([]);
  });

  it("filters, and counts what each value would show", () => {
    const { hits, facets } = search(index, "", { filters: { format: "poster" } });
    expect(hits.map((h) => h.id)).toEqual(["jazz", "sale"]);
    expect(facets.colour).toEqual({ red: 2, black: 1 });
    expect(facets.format).toEqual({ poster: 2, invite: 1, thumbnail: 1, a4: 1 });
    expect(ids("poster", { filters: { colour: ["black", "green"] } })).toEqual(["jazz"]);
  });

  it("adds what is close in meaning below the sure answers, which stay", () => {
    const near = [
      ["party", 0.6],
      ["video", 0.1],
    ] as const;
    expect(ids("poster", { near })).toEqual([...ids("poster"), "party"]);
    expect(search(index, "zzzz", { near }).hits).toMatchObject([
      { id: "party", matched: ["meaning"] },
    ]);
  });

  it("is plain data and lists everything for no words", () => {
    const copy = JSON.parse(JSON.stringify(index)) as Index;
    expect(search(copy, "jazz")).toEqual(search(index, "jazz"));
    expect(search(copy, " ").total).toBe(5);
    expect(search(copy, "", { limit: 2 }).hits).toHaveLength(2);
    expect(search(build([], { title: 1 }), "jazz").hits).toEqual([]);
  });
});
