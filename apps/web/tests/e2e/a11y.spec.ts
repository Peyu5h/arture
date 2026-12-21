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

test("the editor names the design in a heading", async ({ page }) => {
  await page.goto(`/app/d/e2e-heading-${Date.now()}`);
  await expect(page.getByRole("heading", { level: 1, name: "Untitled design" })).toBeAttached();
});

test("the agents scene marks review cards that are still waiting as inactive", async ({ page }) => {
  await page.goto("/");
  await page.locator("#agents").scrollIntoViewIfNeeded();
  await expect(page.locator("#agents article").first()).toBeVisible();
  // checked at several moments while the scene runs; it opens with cards waiting
  let seen = 0;
  for (let i = 0; i < 6; i++) {
    const dim = await page
      .locator("#agents article")
      .evaluateAll((els) =>
        els
          .filter((e) => Number((e as HTMLElement).style.opacity || 1) < 1)
          .map((e) => e.getAttribute("aria-disabled")),
      );
    expect(dim.every((a) => a === "true")).toBe(true);
    seen += dim.length;
    await page.waitForTimeout(700);
  }
  expect(seen).toBeGreaterThan(0);
});
