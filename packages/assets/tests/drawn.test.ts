import { expect, it } from "vitest";
import { CONCEPTS } from "../data/concepts.gen";
import { MORE } from "../data/more.gen";
import { ART, draw, USES } from "../drawn";
import { OURS } from "../scripts/ours";
import { icons, SETS } from "../scripts/sets";
import { concept } from "../src/concept";

const size = (art: (typeof ART)[number]) => {
  const drawn = draw(art);
  return ("d" in drawn ? drawn.d : drawn.body).length;
};

it("names, tags and places every drawing", () => {
  expect(new Set(ART.map((a) => a.name)).size).toBe(ART.length);
  for (const a of ART) {
    expect(a.name, a.name).toMatch(/^[a-z ]+$/);
    expect(a.tags.split(" ").length, a.name).toBeGreaterThanOrEqual(3);
  }
  for (const use of USES)
    expect(ART.filter((a) => a.use === use).length, use).toBeGreaterThanOrEqual(3);
});

it("keeps every drawing small", () => {
  for (const a of ART) expect(size(a), a.name).toBeLessThan(56_000);
  expect(ART.reduce((sum, a) => sum + size(a), 0) / ART.length).toBeLessThan(14_000);
});

// a shape on a page is not cut off at its box, so a drawing may not hang out of it
it("draws inside its own page", () => {
  for (const a of ART) {
    const drawn = draw(a);
    const paths =
      "d" in drawn ? [drawn.d] : [...drawn.body.matchAll(/ d="([^"]*)"/g)].map((m) => m[1]!);
    let [x, y] = [0, 0];
    const out: string[] = [];
    for (const [, cmd, nums] of paths.join("").matchAll(/([MclZ])([^MclZ]*)/g)) {
      const n = (nums!.match(/-?\d+/g) ?? []).map(Number);
      if (cmd === "M") [x, y] = [n[0]!, n[1]!];
      else if (cmd !== "Z") [x, y] = [x + n.at(-2)!, y + n.at(-1)!];
      if (x < -1 || y < -1 || x > a.w + 1 || y > a.h + 1) out.push(`${x} ${y}`);
    }
    expect(out, a.name).toEqual([]);
  }
});

it("has words and a vector for each idea of ours", () => {
  const known = new Set([...CONCEPTS, ...MORE].map(([idea]) => idea));
  const missing = OURS.map(([idea]) => idea).filter((idea) => !known.has(idea));
  expect(missing, "run pnpm --filter @arture/assets extend").toEqual([]);
  const solid = icons(SETS.find((s) => s.id === "game-icons")!).list.map((i) => concept(i.name));
  expect(solid.filter((idea) => !known.has(idea))).toEqual([]);
});
