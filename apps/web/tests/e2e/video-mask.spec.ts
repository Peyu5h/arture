import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { clips, colourAt, exported, far, keepFrames, oneSecond, start } from "./video-kit";

const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();
async function masked(page: Page, shape: string) {
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await inspector(page).getByRole("button", { name: "Mask" }).click();
  await inspector(page).getByTitle(shape, { exact: true }).click();
}

test("a mask is moved on the picture and is the same in the export", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await oneSecond(page);
  await masked(page, "Circle");
  await expect.poll(() => colourAt(page, 0.1, 0.5)).toBe("black");
  await expect.poll(() => colourAt(page, 0.5, 0.5)).toBe("blue");

  const board = page.getByRole("group", { name: "Mask", exact: true });
  const box = (await board.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => colourAt(page, 0.45, 0.5)).toBe("black");
  await expect.poll(() => colourAt(page, 0.8, 0.5)).toBe("blue");
  // the way back is one step, and the arrows go on from there
  await undo(page);
  await expect.poll(() => colourAt(page, 0.45, 0.5)).toBe("blue");
  await board.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(() => colourAt(page, 0.45, 0.5)).toBe("black");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(board).toHaveCount(0);

  await inspector(page)
    .getByLabel("Soft edge")
    .evaluate((el) => {
      const i = el as HTMLInputElement;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(i, "60");
      i.dispatchEvent(new Event("input", { bubbles: true }));
      i.dispatchEvent(new Event("change", { bubbles: true }));
    });
  await inspector(page).getByLabel("Cut a hole instead").check();
  await expect.poll(() => colourAt(page, 0.8, 0.5)).toBe("black");
  await keepFrames(page, await exported(page), [5]);
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => far(page, 5)).toBeLessThan(2.5);
});

test("the mask can be read out, and none takes it away", async ({ page }) => {
  await start(page);
  await masked(page, "Heart");
  const { violations } = await new AxeBuilder({ page })
    .include("aside[aria-label=Inspector]")
    .include("main")
    .analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  await expect.poll(() => colourAt(page, 0.1, 0.1)).toBe("black");
  await inspector(page).getByTitle("None", { exact: true }).click();
  await expect.poll(() => colourAt(page, 0.1, 0.1)).not.toBe("black");
});
