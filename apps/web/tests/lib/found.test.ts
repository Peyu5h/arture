import { expect, test } from "vitest";
import { ADVICE } from "@/found/advice";
import { outline } from "@/found/outline";
import { FOUND } from "@/found/pages";

test("every template has a page of its own with advice and its words", () => {
  expect(new Set(FOUND.map((f) => f.href)).size).toBe(FOUND.length);
  for (const { s, href } of FOUND) {
    expect(ADVICE[s.kind]?.[s.id], href).toBeTruthy();
    const words = outline(s).flatMap((p) => [p.title, ...p.lines]);
    expect(words.join(" ").split(" ").length, href).toBeGreaterThan(30);
    expect(words.join("\n"), href).not.toMatch(/[|]|\*\*|^#|<!--|\]\(/m);
  }
});
