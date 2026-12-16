import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// serious and critical wcag a and aa failures on the main screens, light and dark
const SCREENS = [
  ["landing", "/"],
  ["dashboard", "/app"],
  ["editor", "/app?template=quote-card"],
] as const;

for (const scheme of ["light", "dark"] as const)
  for (const [name, url] of SCREENS)
    test(`${name} in ${scheme} has no serious accessibility failures`, async ({ page }) => {
      // reduced motion settles the landing scenes, so nothing is caught mid fade
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      // the app opens dark by default, so choose the mode as a person would
      await page.addInitScript((m) => localStorage.setItem("theme", m), scheme);
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const bad = r.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      expect(bad).toEqual([]);
    });
