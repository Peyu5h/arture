import { expect, test } from "vitest";
import { headingsIn } from "@/pdf/contents";

const line = (text: string, size: number) => ({
  strings: [],
  text,
  size,
  x: 0,
  y: 0,
  angle: 0,
  w: 100,
});

test("headings are told by their size, and what is no title is left out", () => {
  const body = line("Studio 4 is on the first floor of the boathouse at the end of the row.", 11);
  const pages = [
    { id: "a", lines: [line("Agreement", 24), body, line("1. Rent", 14), body] },
    { id: "b", lines: [line("7", 14), line("2. Hours", 14.1), body, body] },
  ];
  expect(headingsIn(pages)).toEqual([
    { title: "Agreement", page: "a", level: 0 },
    { title: "1. Rent", page: "a", level: 1 },
    { title: "2. Hours", page: "b", level: 1 },
  ]);
  expect(headingsIn([])).toEqual([]);
});
