import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { kit } from "../../../../packages/templates/src/kit";
import { SHOWCASE, shown } from "../../src/marketing/showcase";

// the landing speaks to everyone: no local places, currency or non-latin copy in what it shows
const LOCAL =
  /\b(india|indian|hindi|tamil|mumbai|bandra|jaipur|bengaluru|delhi|pune|diwali|pongal|holi|eid|onam|biryani|tiffin|chai|rupee|lakh|crore)\b|₹/i;
const SCRIPT = /[\u0900-\u0DFF]/;
const LAKH = /\d,\d\d,\d{3}/;
const dir = join(__dirname, "../../src/marketing");

describe("landing showcase", () => {
  it.each(SHOWCASE)("%s has neutral copy", (slug) => {
    const k = kit("p");
    shown(slug).draw(k);
    const text = JSON.stringify(k.ops);
    expect(text).not.toMatch(LOCAL);
    expect(text).not.toMatch(SCRIPT);
  });

  it("landing copy and template picks stay neutral", () => {
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) {
      const src = readFileSync(join(dir, f), "utf8");
      expect(src, f).not.toMatch(LOCAL);
      expect(src, f).not.toMatch(SCRIPT);
      expect(src, f).not.toMatch(LAKH);
      expect(src, `${f} must pick templates through showcase.ts`).not.toMatch(/getTemplate\(/);
    }
  });
});
