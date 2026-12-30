import { expect, type Page, test } from "@playwright/test";
import { at, clips, exported, far, keepFrames, saved, shown, start } from "./video-kit";

const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();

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
  await saved(page);
  await page.reload();
  await expect(clips(page).and(page.getByLabel(/reversed/))).toHaveCount(1);
  await at(page, 0);
  await expect.poll(() => shown(page)).toBe(119);
});

test("two clips turned round at once both make it, and leave nothing behind", async ({ page }) => {
  await start(page);
  await at(page, 60);
  await page.keyboard.press("s");
  await expect(clips(page)).toHaveCount(2);
  await page.keyboard.press("Control+a");
  await page.keyboard.press("b");
  await expect(page.getByText("It waits for the one before.")).toBeVisible();
  await expect(clips(page).and(page.getByLabel(/reversed/))).toHaveCount(2, { timeout: 60_000 });
  await expect(page.getByText("Reversing the clip")).toHaveCount(0);
  for (const [f, source] of [
    [10, 49],
    [70, 109],
  ] as const) {
    await at(page, f);
    await expect.poll(() => shown(page), `frame ${f}`).toBe(source);
  }
  const left = () =>
    page.evaluate(async () => {
      const names: string[] = [];
      for await (const n of (await navigator.storage.getDirectory()).keys()) names.push(n);
      return names;
    });
  await expect.poll(left).toEqual([]);
  // and what was kept is a copy, not a pointer to what is gone
  await saved(page);
  await page.reload();
  await expect(clips(page)).toHaveCount(2);
  await at(page, 10);
  await expect.poll(() => shown(page)).toBe(49);
});
