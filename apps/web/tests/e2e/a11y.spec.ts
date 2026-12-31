import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openPhoto } from "./photo-kit";

// serious and critical wcag a and aa failures
const failures = async (page: Page) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};
const inMode = async (page: Page, scheme: "light" | "dark") => {
  // reduced motion settles the landing scenes, so nothing is caught mid fade
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  // the app opens dark by default, so choose the mode as a person would
  await page.addInitScript((m) => localStorage.setItem("theme", m), scheme);
};

// the main screens, light and dark
const SCREENS = [
  ["landing", "/"],
  ["dashboard", "/app"],
  ["dashboard for slides", "/app?make=slides"],
  ["dashboard for video", "/app?make=video"],
  ["dashboard for a document", "/app?make=doc"],
  ["dashboard for a photo", "/app?make=photo"],
  ["editor", "/app?template=quote-card"],
] as const;

for (const scheme of ["light", "dark"] as const)
  for (const [name, url] of SCREENS)
    test(`${name} in ${scheme} has no serious accessibility failures`, async ({ page }) => {
      await inMode(page, scheme);
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      expect(await failures(page)).toEqual([]);
    });

for (const scheme of ["light", "dark"] as const)
  test(`the photo editor in ${scheme} has no serious accessibility failures`, async ({ page }) => {
    await inMode(page, scheme);
    await openPhoto(page);
    for (const group of ["Looks", "Curves", "Levels", "Single colours", "Style"])
      await page.getByRole("button", { name: group, exact: true }).click();
    await page.getByRole("button", { name: "Add a mask" }).click();
    expect(await failures(page)).toEqual([]);
    for (const [key, tool] of [
      ["c", "Crop"],
      ["m", "Select a box"],
      ["b", "Brush"],
      ["r", "Retouch"],
      ["u", "Shape"],
      ["Shift+g", "Gradient"],
    ] as const) {
      await page.keyboard.press(key);
      await expect(
        page.getByRole("button", { name: tool, exact: true, pressed: true }),
      ).toBeVisible();
      expect(await failures(page)).toEqual([]);
    }
    await page.keyboard.press("ControlOrMeta+Alt+c");
    await expect(page.getByRole("dialog", { name: "Size" })).toBeVisible();
    expect(await failures(page)).toEqual([]);
  });

test("the editor names the design in a heading", async ({ page }) => {
  await page.goto(`/app/d/e2e-heading-${Date.now()}`);
  await expect(page.getByRole("heading", { level: 1, name: "Untitled design" })).toBeAttached();
});

test("the agents scene opens each kind of work from the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.locator("#agents");
  const picture = scene.getByRole("img").first();
  await expect(picture).toHaveAccessibleName(/invitation/i);
  const slides = scene.getByRole("button", { name: "Slides" });
  await slides.focus();
  await page.keyboard.press("Enter");
  await expect(slides).toHaveAttribute("aria-pressed", "true");
  await expect(picture).toHaveAccessibleName(/deck|slides/i);
  // the steps of the closed ones are not read out
  const open = scene.locator(".flow-more:not([inert])");
  await expect(open).toHaveCount(1);
  await expect(open.getByRole("listitem")).toHaveText([
    "Plans the story",
    "Draws every slide",
    "Writes the speaker notes",
  ]);
});
