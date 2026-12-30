import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { clips, exported, far, keepFrames, picture, start } from "./video-kit";

const panel = (page: Page) => page.getByRole("complementary", { name: "Animations" });
const add = (page: Page, name: string) =>
  panel(page).getByRole("button", { name: `Add ${name}`, exact: true });
const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();

async function shelf(page: Page) {
  await page
    .getByRole("navigation", { name: "Insert" })
    .getByRole("button", { name: "Animate" })
    .first()
    .click();
}

test("a clip is given ways to come and go, the same in the export", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await page.locator("[data-stage]").focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("w");
  await expect(page.locator("[data-length]")).toHaveText(/00:01:00/);
  await shelf(page);
  // words come in ways of their own, which a picture is not offered
  await expect(add(page, "Typewriter")).toHaveCount(0);
  await add(page, "Bounce").click();
  await expect(inspector(page).getByRole("combobox", { name: "Entrance" })).toHaveText("Bounce");
  await inspector(page).getByRole("radio", { name: "Left", exact: true }).click();
  await panel(page).getByLabel("Animation length, in seconds").fill("0.5");
  await page.keyboard.press("Enter");
  await panel(page).getByRole("radio", { name: "Out" }).click();
  await add(page, "Tip over").click();
  await panel(page).getByLabel("Animation length, in seconds").fill("0.4");
  await page.keyboard.press("Enter");

  const FRAMES = [3, 15, 26];
  await keepFrames(page, await exported(page), FRAMES);
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  let at = 0;
  for (const f of FRAMES) {
    for (; at < f; at++) await page.keyboard.press("ArrowRight");
    await expect.poll(() => far(page, f), `frame ${f}`).toBeLessThan(2.5);
  }
  await undo(page);
  await undo(page);
  await expect.poll(() => far(page, 26)).toBeGreaterThan(10);
});

test("words get their own ways, and a second press takes one off", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Add title" }).click();
  await page.keyboard.press("Escape");
  await page.locator("[data-clip][data-type=text]").click();
  const plain = await picture(page);
  await inspector(page).getByRole("button", { name: "See them move" }).click();
  await add(page, "Typewriter").click();
  await expect.poll(() => picture(page)).not.toBe(plain);
  await expect(add(page, "Typewriter")).toHaveAttribute("aria-pressed", "true");
  await add(page, "Typewriter").click();
  await expect(add(page, "Typewriter")).toHaveAttribute("aria-pressed", "false");
  await expect(inspector(page).getByRole("combobox", { name: "Entrance" })).toHaveText("None");
  await panel(page).getByRole("radio", { name: "All along" }).click();
  await add(page, "Heartbeat").dragTo(clips(page).and(page.locator("[data-type=video]")), {
    targetPosition: { x: 60, y: 30 },
  });
  await page.locator("[data-type=video]").click({ position: { x: 60, y: 30 } });
  await expect(inspector(page).getByRole("combobox", { name: "Loop" })).toHaveText("Heartbeat");
});

for (const scheme of ["light", "dark"] as const)
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme });
    test(`no serious accessibility failures in ${scheme}`, async ({ page }) => {
      await start(page);
      await shelf(page);
      await add(page, "Flip").click();
      const { violations } = await new AxeBuilder({ page })
        .include("aside[aria-label=Inspector]")
        .include("aside[aria-label=Animations]")
        .analyze();
      const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    });
  });
