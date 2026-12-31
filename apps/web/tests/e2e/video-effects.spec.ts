import { expect, type Page, test } from "@playwright/test";
import {
  accessible,
  clips,
  exported,
  far,
  keepFrames,
  oneSecond,
  picture,
  start,
} from "./video-kit";

const panel = (page: Page) => page.getByRole("complementary", { name: "Effects" });
const add = (page: Page, name: string) => panel(page).getByRole("button", { name: `Add ${name}` });
const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();

async function shelf(page: Page) {
  await page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: "Effects" })
    .first()
    .click();
}

test("every effect changes the picture in a way of its own", async ({ page }) => {
  await start(page);
  await shelf(page);
  const tiles = panel(page).locator("[data-tile]");
  await expect(tiles.first()).toBeVisible();
  const all = await tiles.count();
  expect(all).toBeGreaterThan(25);
  for (let i = 0; i < all; i++) await tiles.nth(i).scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      tiles.evaluateAll((l) => new Set(l.map((t) => t.querySelector("canvas")!.toDataURL())).size),
    )
    .toBe(all);
});

test("effects are laid over a clip and are the same in the export", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  const plain = await picture(page);
  await shelf(page);
  await panel(page).getByLabel("Search effects").fill("quarter dots");
  await expect(panel(page).getByText("Nothing for")).toBeVisible();
  await panel(page).getByLabel("Search effects").fill("");
  await add(page, "Mosaic").click();
  await expect(add(page, "Mosaic")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => picture(page)).not.toBe(plain);
  await add(page, "Light leak").click();
  await inspector(page).getByRole("button", { name: "Effects" }).click();
  await expect(inspector(page).getByLabel("Light leak", { exact: true })).toHaveValue("50");

  await oneSecond(page);
  await keepFrames(page, await exported(page), [20]);
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  for (let now = 0; now < 20; now++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => far(page, 20)).toBeLessThan(2.5);
  // the export has the light in it, so without it they part
  await clips(page)
    .first()
    .click({ position: { x: 60, y: 30 } });
  await inspector(page).getByRole("button", { name: "Remove Light leak" }).click();
  await expect.poll(() => far(page, 20)).toBeGreaterThan(4);
  await undo(page);
  await expect.poll(() => far(page, 20)).toBeLessThan(2.5);
});

test("an effect is dragged onto one clip and taken off with a second press", async ({ page }) => {
  await start(page);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await page.keyboard.press("Control+d");
  await expect(clips(page)).toHaveCount(2);
  await page.keyboard.press("Escape");
  await shelf(page);
  await add(page, "Halftone").dragTo(clips(page).nth(1), { targetPosition: { x: 80, y: 30 } });
  await expect(clips(page).nth(1).locator("[data-effects]")).toHaveCount(1);
  await expect(clips(page).first().locator("[data-effects]")).toHaveCount(0);
  await expect(clips(page)).toHaveCount(2);
  await add(page, "Halftone").click();
  await expect(page.locator("[data-effects]")).toHaveCount(0);
});

test("no serious accessibility failures in either theme", async ({ page }) => {
  await start(page);
  await shelf(page);
  await add(page, "Glitch").click();
  await inspector(page).getByRole("button", { name: "Effects" }).click();
  await accessible(page, [
    "aside[aria-label=Inspector]",
    "aside[aria-label=Effects]",
    "[aria-label=Timeline]",
  ]);
});

test("a cut made with an effect is the same in the export", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await oneSecond(page);
  await page.keyboard.press("Home");
  for (let now = 0; now < 15; now++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("s");
  await expect(clips(page)).toHaveCount(2);
  await page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: "Transitions" })
    .first()
    .click();
  const shelf = page.getByRole("complementary", { name: "Transitions" });
  await shelf.getByRole("button", { name: "Add Pixels" }).click();
  await expect(page.getByLabel(/^Pixels, at/)).toBeVisible();
  await keepFrames(page, await exported(page), [14]);
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  for (let now = 0; now < 14; now++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => far(page, 14)).toBeLessThan(2.5);
  await shelf.getByRole("button", { name: "Remove" }).click();
  await expect.poll(() => far(page, 14)).toBeGreaterThan(3);
});

test("the long menu of a cut stays on a short screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await start(page);
  await oneSecond(page);
  await page.keyboard.press("Home");
  for (let now = 0; now < 15; now++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("s");
  await page.getByLabel(/^Add a transition, at/).click();
  const menu = page.getByRole("menu");
  const box = (await menu.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(640);
  await menu.getByRole("menuitemradio", { name: "Rush" }).click();
  await expect(page.getByLabel(/^Rush, at/)).toBeVisible();
});
