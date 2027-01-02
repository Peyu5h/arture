import { readFile } from "node:fs/promises";
import { beforeAll, expect, it, vi } from "vitest";
import { fonts, outline } from "@/editor/export/pdf-text";

beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string) => new Response(await readFile(`public${url}`)));
  return () => vi.unstubAllGlobals();
});

const at = { x: 0, y: 0, size: 100, spacing: 0, italic: false };
// how wide the outlines of a text are on the page
async function width(family: string, text: string) {
  const d = outline(await fonts(family, 700, false, text), text, at);
  const xs = [...d.matchAll(/(-?[\d.]+)[ ,]-?[\d.]+/g)].map((m) => +m[1]!);
  return Math.max(...xs) - Math.min(...xs);
}

it.each(["Lalezar", "Reem Kufi", "Noto Nastaliq Urdu"])("joins arabic letters in %s", async (f) => {
  const [one, three] = [await width(f, "ب"), await width(f, "ببب")];
  expect(one).toBeGreaterThan(20);
  expect(three).toBeLessThan(one * 2.2);
});

it("sets every letter of a long word in nastaliq", async () => {
  expect(await width("Noto Nastaliq Urdu", "مبارک")).toBeGreaterThan(100);
});
