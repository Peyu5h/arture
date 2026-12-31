import { expect, test } from "vitest";
import { placesOf, respell } from "@/pdf/respell";

const run = (text: string, weight = 400) => ({
  text,
  weight,
  font: "Tinos",
  size: 12,
  color: "#000",
});
const say = (runs: { text: string; weight?: number }[]) => runs.map((r) => [r.text, r.weight]);

test("words are found large or small, each place once", () => {
  expect(placesOf("Rent, rent and RENT", "rent")).toEqual([
    { from: 0, to: 4 },
    { from: 6, to: 10 },
    { from: 15, to: 19 },
  ]);
  expect(placesOf("aaa", "aa")).toEqual([{ from: 0, to: 2 }]);
  expect(placesOf("anything", "")).toEqual([]);
  // the small one of this letter is two, which would shift the places after it
  expect(placesOf("İstanbul rent", "rent")).toEqual([{ from: 9, to: 13 }]);
});

test("new words look like the first of those they stand in for", () => {
  const runs = [run("Due in "), run("May", 700), run(" or June")];
  expect(say(respell(runs, [{ from: 7, to: 10 }], "April"))).toEqual([
    ["Due in ", 400],
    ["April", 700],
    [" or June", 400],
  ]);
  // over two looks, and twice
  expect(
    say(
      respell(
        runs,
        [
          { from: 0, to: 3 },
          { from: 4, to: 10 },
        ],
        "x",
      ),
    ),
  ).toEqual([
    ["x x", 400],
    [" or June", 400],
  ]);
  expect(respell([run("Due")], [{ from: 0, to: 3 }], "")).toEqual([]);
});
