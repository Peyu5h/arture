import type { TextRun } from "@arture/schema";
import { expect, it } from "vitest";
import { normalizeRuns, replaceText } from "../src";

const r = (text: string, weight = 400): TextRun => ({
  text,
  font: "Geist",
  weight,
  size: 10,
  color: "#000000",
});

it("merges equal neighbours and drops empty runs", () => {
  expect(normalizeRuns([r("a"), r("b"), r(""), r("c", 700)])).toEqual([r("ab"), r("c", 700)]);
  expect(normalizeRuns([r("")])).toEqual([r("")]);
});

it("keeps styles around an edit and types in the style before the cursor", () => {
  const runs = [r("Hello "), r("bold", 700), r(" world")];
  expect(replaceText(runs, "Hello bolder world")).toEqual([
    r("Hello "),
    r("bolder", 700),
    r(" world"),
  ]);
  expect(replaceText(runs, "Hello world")).toEqual([r("Hello world")]);
  expect(replaceText(runs, "Hi bold world")).toEqual([r("Hi "), r("bold", 700), r(" world")]);
  expect(replaceText(runs, "Hello bold world!")).toEqual([
    r("Hello "),
    r("bold", 700),
    r(" world!"),
  ]);
});
