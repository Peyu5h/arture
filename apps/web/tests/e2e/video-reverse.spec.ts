import { expect, type Page, test } from "@playwright/test";
import { clips, exported, far, keepFrames, start } from "./video-kit";

const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();

// which frame of the footage is up, by where its bar is
const shown = (page: Page) =>
  page.getByLabel("Preview").evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const row = c.getContext("2d")!.getImageData(0, c.height >> 1, c.width, 1).data;
    let [sum, n] = [0, 0];
    for (let x = 0; x < c.width; x++) if (row[x * 4]! > 160) [sum, n] = [sum + x, n + 1];
    return n ? Math.round((((sum / n) * 640) / c.width - 20) / 5) : -1;
  });
async function at(page: Page, frame: number) {
  await page.locator("[data-stage]").focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  for (let i = 0; i < Math.floor(frame / 30); i++) await page.keyboard.press("Shift+ArrowRight");
  for (let i = 0; i < frame % 30; i++) await page.keyboard.press("ArrowRight");
}

test("a clip plays backwards, in the export too, and forwards again", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await at(page, 10);
  await expect.poll(() => shown(page)).toBe(10);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await page.keyboard.press("b");
  const turned = clips(page).and(page.getByLabel(/beach, reversed\.mp4/));
  await expect(turned).toHaveCount(1, { timeout: 60_000 });
  await expect(inspector(page).getByRole("button", { name: "Backwards" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("[data-length]")).toHaveText(/00:04:00/);
  for (const f of [10, 95, 40]) {
    await at(page, f);
    await expect.poll(() => shown(page), `frame ${f}`).toBe(119 - f);
  }
  await keepFrames(page, await exported(page), [40]);
  await at(page, 40);
  await expect.poll(() => far(page, 40)).toBeLessThan(2.5);

  await turned.click({ position: { x: 100, y: 30 } });
  await page.keyboard.press("b");
  await expect(clips(page).and(page.getByLabel(/beach\.mp4/))).toHaveCount(1);
  await at(page, 10);
  await expect.poll(() => shown(page)).toBe(10);
  await undo(page);
  await expect(turned).toHaveCount(1);
});

test("a reversed clip is still there after a reload", async ({ page }) => {
  await start(page);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await inspector(page).getByRole("button", { name: "Backwards" }).click();
  await expect(clips(page).and(page.getByLabel(/reversed/))).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(800);
  await page.reload();
  await expect(clips(page).and(page.getByLabel(/reversed/))).toHaveCount(1);
  await at(page, 0);
  await expect.poll(() => shown(page)).toBe(119);
});
