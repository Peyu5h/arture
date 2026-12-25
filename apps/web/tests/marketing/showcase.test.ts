import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Engine } from "@arture/engine";
import { drawing } from "@arture/templates";
import { describe, expect, it } from "vitest";
import { SHOWCASE, shown } from "../../src/marketing/showcase";

// the landing speaks to everyone: no local places, currency or non-latin copy in what it shows
const LOCAL =
  /\b(india|indian|hindi|tamil|mumbai|bandra|jaipur|bengaluru|delhi|pune|diwali|pongal|holi|eid|onam|biryani|tiffin|chai|rupee|lakh|crore)\b|₹/i;
const SCRIPT = /[\u0900-\u0DFF]/;
const LAKH = /\d,\d\d,\d{3}/;
// the one invitation that is meant to be local, in hindi from top to bottom
const PUJA = ["agents/invite.tsx", "agents/puja.tsx"];
const dir = join(__dirname, "../../src/marketing");

describe("landing showcase", () => {
  it.each(SHOWCASE)("%s has neutral copy", async (slug) => {
    const engine = new Engine();
    (await drawing(shown(slug)))(engine, engine.addPage(1, 1));
    const text = JSON.stringify([...engine.store.all()]);
    expect(text).not.toMatch(LOCAL);
    expect(text).not.toMatch(SCRIPT);
  });

  it("landing copy and template picks stay neutral", () => {
    for (const f of readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) =>
      /\.tsx?$/.test(f),
    )) {
      const src = readFileSync(join(dir, f), "utf8");
      if (!PUJA.includes(f)) {
        expect(src, f).not.toMatch(LOCAL);
        expect(src, f).not.toMatch(SCRIPT);
      }
      expect(src, f).not.toMatch(LAKH);
      if (f !== "showcase.ts")
        expect(src, `${f} must pick templates through showcase.ts`).not.toMatch(/getTemplate\(/);
    }
  });
});
