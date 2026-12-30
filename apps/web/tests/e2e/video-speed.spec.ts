import { expect, type Page, test } from "@playwright/test";
import { accessible, at, clips, exported, far, keepFrames, shown, start } from "./video-kit";

const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const length = (page: Page) => page.locator("[data-length]");
async function curve(page: Page) {
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  const fold = inspector(page).getByRole("button", { name: "Speed curve" });
  if ((await fold.getAttribute("aria-expanded")) !== "true") await fold.click();
}
const preset = (page: Page, name: string) =>
  inspector(page).getByRole("button", { name, exact: true });

test("a shot speeds up and slows down along the way, in the export too", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await curve(page);
  await preset(page, "Jump").click();
  // 1x, up to 6x and back, is 1.5x on the whole
  await expect(length(page)).toHaveText(/00:02:20/);
  await expect(inspector(page).getByText("Silent while the speed changes.")).toBeVisible();
  for (const [frame, source] of [
    [20, 20],
    [40, 60],
    [60, 100],
  ] as const) {
    await at(page, frame);
    await expect
      .poll(async () => Math.abs((await shown(page)) - source), `frame ${frame}`)
      .toBeLessThanOrEqual(3);
  }
  await keepFrames(page, await exported(page), [40]);
  await at(page, 40);
  await expect.poll(() => far(page, 40)).toBeLessThan(2.5);
});

test("the curve is set by hand, and one speed brings it back", async ({ page }) => {
  await start(page);
  await curve(page);
  await expect(inspector(page).getByRole("slider", { name: /^Speed at/ })).toHaveCount(0);
  await preset(page, "Ease in").click();
  const points = inspector(page).getByRole("slider", { name: /^Speed at/ });
  await expect(points).toHaveCount(3);
  const was = await length(page).textContent();
  await points.last().focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowDown");
  await expect.poll(() => length(page).textContent()).not.toBe(was);
  await expect(points.last()).toBeFocused();

  const from = (await points.nth(1).boundingBox())!;
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(from.x + 45, from.y - 20, { steps: 4 });
  await page.mouse.up();
  await expect(points.nth(1)).not.toHaveAccessibleName("Speed at 40%");
  // a press alone, or a pull that is given up, changes nothing
  const now = await length(page).textContent();
  const name = (await points.nth(1).getAttribute("aria-label"))!;
  const there = (await points.nth(1).boundingBox())!;
  await page.mouse.click(there.x + 8, there.y + 2);
  await page.mouse.move(there.x + 5, there.y + 5);
  await page.mouse.down();
  await page.mouse.move(there.x + 30, there.y + 30, { steps: 4 });
  await expect(points.nth(1)).not.toHaveAccessibleName(name);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(points.nth(1)).toHaveAccessibleName(name);
  await expect(length(page)).toHaveText(now!);
  await inspector(page).getByRole("button", { name: "Add a point" }).click();
  await expect(points).toHaveCount(4);
  await points.nth(1).focus();
  await page.keyboard.press("Delete");
  await expect(points).toHaveCount(3);
  await expect(clips(page)).toHaveCount(1);

  await accessible(page, ["aside[aria-label=Inspector]"]);

  await preset(page, "Even").click();
  await expect(points).toHaveCount(0);
  await inspector(page)
    .getByLabel(/^Speed, 1 is/)
    .fill("1");
  await page.keyboard.press("Enter");
  await expect(length(page)).toHaveText(/00:04:00/);
});
