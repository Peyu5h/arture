import { scorer } from "@arture/assets/semantic";
import { expect, it } from "vitest";
import recorded from "../../assets/tests/fixtures/query-vectors.json";
import { makeIndex } from "../scripts/find";
import { TEMPLATES } from "../src";
import { findTemplates } from "../src/find";
import { INDEX } from "../src/find/index.gen";
import { BITS, SLUGS } from "../src/find/vectors.gen";
import { QUERIES } from "./fixtures/queries";

it("is up to date with the designs and their pictures", async () => {
  expect(
    JSON.stringify(await makeIndex()) === JSON.stringify(INDEX),
    "run pnpm --filter @arture/templates build:index",
  ).toBe(true);
}, 60_000);

it("answers what people ask for", () => {
  const known = new Set(TEMPLATES.map((t) => t.slug));
  let [first, third] = [0, 0];
  const missed: string[] = [];
  for (const [q, right] of QUERIES) {
    const answers = right.split(" ");
    for (const slug of answers) expect(known.has(slug), slug).toBe(true);
    const ids = findTemplates(q).hits.map((h) => h.id);
    if (answers.includes(ids[0]!)) first++;
    if (ids.slice(0, 3).some((id) => answers.includes(id))) third++;
    if (!answers.includes(ids[0]!)) missed.push(`${q}: ${ids.slice(0, 3).join(", ")}`);
  }
  const share = (n: number) => `${n} of ${QUERIES.length}`;
  console.log(`right first ${share(first)}, in the first three ${share(third)}`);
  expect(first / QUERIES.length, missed.join("\n")).toBeGreaterThan(0.95);
  expect(third / QUERIES.length, missed.join("\n")).toBeGreaterThan(0.98);
});

it("reads size, pages and colours from the design", () => {
  const only = (filters: Record<string, string>) =>
    findTemplates("", { filters, limit: 100 }).hits.map((h) => h.id);
  expect(only({ kind: "Business card" }).sort()).toEqual([
    "advocate-card",
    "architect-card",
    "chai-cafe-card",
  ]);
  expect(only({ kind: "Slides", pages: "several" })).toContain("investor-deck");
  expect(only({ colour: "red", kind: "Poster" })).toContain("night-shift");
  expect(only({ shape: "wide", look: "bold" })).toContain("flash-sale");
  const { total, facets } = findTemplates("");
  expect(total).toBe(TEMPLATES.length);
  expect(Object.keys(facets).slice(0, 6)).toEqual([
    ...["kind", "format", "look", "colour", "shape", "pages"],
  ]);
});

it("finds a wish by its day, the country that keeps it and the language on it", () => {
  const first = (q: string, filters?: Record<string, string>) =>
    findTemplates(q, { filters }).hits.map((h) => h.id);
  const diwali = TEMPLATES.filter((t) => t.wish?.day === "Diwali");
  expect(first("", { day: "Diwali" }).sort()).toEqual(diwali.map((t) => t.slug).sort());
  expect(first("", { country: "Bangladesh", language: "Bengali" })).toHaveLength(3);
  expect(first("deepavali lamps lettering")[0]).toBe("diwali-written-in-lamps");
  expect(first("15 august status").slice(0, 3)).toContain("jai-hind-on-the-hill");
  expect(first("bihu assamese")[0]).toBe("bohag-bihu");
});

it("says what every template is for", () => {
  for (const t of TEMPLATES)
    expect(
      findTemplates(t.title)
        .hits.slice(0, 6)
        .map((h) => h.id),
      t.title,
    ).toContain(t.slug);
});

it("answers a mood or a theme by meaning when no word fits", () => {
  expect(SLUGS, "run pnpm --filter @arture/templates build:index").toEqual(
    TEMPLATES.map((t) => t.slug),
  );
  // recorded once from the real model, in thousandths
  const bytes = new Int8Array(Buffer.from(recorded.int8, "base64"));
  for (const [q, right] of [
    ["healthy food", "aaj-ki-thali"],
    ["medical checkup", "health-camp-malayalam"],
    ["movie night", "short-film-festival"],
    ["celebration", "balloon-birthday"],
    ["ocean", "pitch-deck"],
  ] as const) {
    const at = recorded.queries.indexOf(q) * 1024;
    const vector = Float32Array.from(bytes.subarray(at, at + 1024), (v) => v / 1000);
    expect(scorer(vector)(BITS, SLUGS, 1)[0]![0], q).toBe(right);
  }
});
