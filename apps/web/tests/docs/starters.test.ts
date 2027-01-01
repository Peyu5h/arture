import { existsSync } from "node:fs";
import { startersOf } from "@arture/templates/starters";
import { expect, it } from "vitest";
import { openMarkdown } from "@/docs/convert/markdown";
import { COVERS, PAGES } from "@/docs/starters";
import { STARTS } from "@/docs/starts";

it("has a filled page and a picture for every one in the library", () => {
  const known = { ...STARTS, ...PAGES };
  expect(Object.keys(known).sort()).toEqual(
    startersOf("doc")
      .map((s) => s.id)
      .sort(),
  );
  for (const id of Object.keys(known))
    expect(existsSync(`public/starters/doc/${id}.webp`), id).toBe(true);
  for (const [name] of Object.values(COVERS))
    expect(existsSync(`public/assets/videos/${name}.webp`), name).toBe(true);
});

it("reads each page whole: a name, and no mark of markdown left over", () => {
  for (const [id, text] of Object.entries(PAGES)) {
    const { title, blocks } = openMarkdown(text);
    expect(title, id).toBeTruthy();
    const words = JSON.stringify(blocks);
    expect(words, id).not.toMatch(/"text":"[^"]*(\*\*|\[ \]|<!--|\[!|\| )/);
    expect(words, id).not.toContain("—");
  }
});
