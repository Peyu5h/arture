import { expect, it } from "vitest";
import { CONCEPTS } from "../data/concepts.gen";
import { MORE } from "../data/more.gen";
import { SHAPE_NAMES } from "../data/vectors.gen";
import { icons, SETS } from "../scripts/sets";
import { choose, type Entry, entries, type Library, SHAPES, STYLES, search } from "../src";
import { related, scorer } from "../src/semantic";
import { QUERIES } from "./fixtures/queries";
import recorded from "./fixtures/query-vectors.json";

const packs = SETS.map((set) => ({ set, ...icons(set) }));
const lib: Library = {
  v: 1,
  sets: packs.map(({ set, vb, cats }) => ({ ...set, vb, cats: cats.map((c) => c.toLowerCase()) })),
  items: packs.flatMap(({ list }, si) =>
    list.map((i): [string, number, number, number, number] => [
      i.name,
      si,
      STYLES.indexOf(i.style),
      0,
      i.cat ?? -1,
    ]),
  ),
  tags: Object.fromEntries(
    [...CONCEPTS, ...MORE].map(([k, t]) => [k, t.split(", ").slice(0, 6).join(" ")]),
  ),
};
const all = entries(lib);
// recorded once from the real model, in thousandths
const vectors = Float32Array.from(
  new Int8Array(Buffer.from(recorded.int8, "base64")),
  (v) => v / 1000,
);
const answers = new Map(
  recorded.queries.map((q, i) => [q, related(scorer(vectors.subarray(i * 1024, (i + 1) * 1024)))]),
);

// the share of queries whose first ten results are at least half right
function hitRate(pool: Entry[], semantic: boolean) {
  const good = QUERIES.filter(([q, right]) => {
    const { hits } = search(pool, q, semantic ? { related: answers.get(q) } : {}, 10);
    return hits.filter((e) => right.test(e.name.replaceAll(" ", "-"))).length >= 5;
  });
  return good.length / QUERIES.length;
}

// before tags and vectors the same queries scored 0.11, 0.07 and 0.02
it.each([
  ["icons", ["icon"], 0.7, 0.85],
  ["stickers", ["sticker"], 0.38, 0.54],
  ["elements", ["shape", "illustration", "sticker"], 0.52, 0.78],
] as const)(
  "answers ideas with %s, by words and by meaning",
  (_, kinds, words, meaning) => {
    const pool = all.filter((e) => (kinds as readonly string[]).includes(e.kind));
    expect(hitRate(pool, false)).toBeGreaterThanOrEqual(words);
    expect(hitRate(pool, true)).toBeGreaterThanOrEqual(meaning);
    // hundreds of searches through the whole library
  },
  30_000,
);

it("never moves a first answer when the semantic one arrives", () => {
  const stickers = all.filter((e) => e.kind === "sticker");
  for (const [q] of QUERIES) {
    const first = search(stickers, q, { sure: true }).hits.map((e) => e.id);
    const full = search(stickers, q, { related: answers.get(q) }).hits.map((e) => e.id);
    expect(full.slice(0, first.length), q).toEqual(first);
  }
});

it("has a vector for every shape", () => {
  expect(SHAPE_NAMES, "run pnpm --filter @arture/assets concepts").toEqual(
    SHAPES.map((s) => s.name),
  );
});

const pick = (q: string, n = 8) => choose(all, q, { limit: n, related: answers.get(q) });
it("chooses by where a thing goes as well as what it shows", () => {
  expect(pick("floral corner").every((e) => e.use === "corner decoration")).toBe(true);
  expect(pick("sunset background")[0]?.name).toBe("sunset-sea");
  // nothing is called this, and a frame is still wanted
  expect(pick("zzz frame", 4).filter((e) => /^(frame|holder)/.test(e.use))).toHaveLength(4);
  expect(pick("phone icon")[0]).toMatchObject({ kind: "icon", name: "phone" });
});

it("chooses different things, the best drawn first", () => {
  for (const q of ["coffee", "birthday", "wedding", "winter"]) {
    const got = pick(q);
    expect(new Set(got.map((e) => e.idea)).size, q).toBeGreaterThanOrEqual(7);
    expect(got[0]!.set, q).toMatch(/arture|shapes|game-icons|fluent-emoji$/);
  }
});
