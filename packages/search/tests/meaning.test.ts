import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { meaning, Words } from "../src/meaning";

const at = join(import.meta.dirname, "../../../apps/web/public/meaning");
const words = new Words(
  readFileSync(join(at, "words.txt"), "utf8").split(" "),
  new Int8Array(readFileSync(join(at, "words.bin"))),
);
const near = meaning(words, [
  { id: "recipe", parts: ["Recipe", "food to cook at home"] },
  { id: "invoice", parts: ["Invoice", "money a customer has to pay"] },
  { id: "trip", parts: ["Trip", "travel with bags and hotels"] },
]);
const best = (q: string) => near(q).sort((a, b) => b[1] - a[1])[0]?.[0];

it("finds what is meant by words that are in none of them", () => {
  expect(best("baking bread")).toBe("recipe");
  expect(best("bill somebody")).toBe("invoice");
  expect(best("flight to the beach")).toBe("trip");
});
it("has nothing to say about words it does not know", () => {
  expect(near("qwertz")).toEqual([]);
  expect(near("the of and")).toEqual([]);
});
it("is surest of the same word", () => {
  const [, close] = near("recipe").find(([id]) => id === "recipe")!;
  expect(close).toBeGreaterThan(0.9);
});
