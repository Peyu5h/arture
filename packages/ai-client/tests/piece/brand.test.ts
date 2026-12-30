import { BrandKit } from "@arture/schema";
import { expect, test } from "vitest";
import { brandPrompt, LOGO, wantsBrand } from "../../src/piece";

const kit = BrandKit.parse({
  name: "Northline",
  colors: ["#0f4c3a", "#f2b705"],
  heading: { family: "Fraunces", weight: 700 },
  body: { family: "DM Sans", weight: 400 },
});

test("a designer is told the colours, the faces and where the logo is", () => {
  const plain = brandPrompt(kit);
  for (const s of ["Northline", "#0f4c3a, #f2b705", "Fraunces at weight 700", "DM Sans"])
    expect(plain).toContain(s);
  expect(plain).not.toContain(LOGO);
  const logo = { sha: "a".repeat(64), w: 400, h: 120 };
  expect(brandPrompt({ ...kit, logo })).toContain(`"photo:${LOGO}", 400 by 120`);
});

test("new work is in their brand, unless it is for the family or already begun", () => {
  const on = { auto: true };
  expect(wantsBrand(on, "Poster for our spring sale", "shop", true)).toBe(true);
  expect(wantsBrand(on, "Make the title bigger", undefined, false)).toBe(false);
  expect(wantsBrand(on, "An invitation to our wedding", "wedding", true)).toBe(false);
  expect(wantsBrand({ auto: false }, "Poster for our spring sale", "shop", true)).toBe(false);
  // somebody who says it gets it
  expect(wantsBrand({ auto: false }, "Put this in our brand colours", undefined, false)).toBe(true);
});
