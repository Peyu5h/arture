import AxeBuilder from "@axe-core/playwright";
import { devices, expect, type Page, test } from "@playwright/test";
import { clips, exported, far, footage, keepFrames, open, picture, start } from "./video-kit";

const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const surface = (page: Page) => page.locator("[data-stage]");
const undo = (page: Page) => page.keyboard.press("Control+z");

// moves a slider the way a person ends up with it
async function slide(page: Page, label: string, value: number) {
  const s = inspector(page).getByLabel(label, { exact: true });
  await s.evaluate((el, v) => {
    const i = el as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(i, `${v}`);
    i.dispatchEvent(new Event("input", { bubbles: true }));
    i.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}
async function cropLeft(page: Page, part: number) {
  await surface(page).dblclick({ position: { x: 300, y: 200 } });
  const side = page.locator('[data-crop-handle="-10"]');
  const box = (await page.getByRole("group", { name: "Crop" }).boundingBox())!;
  const at = (await side.boundingBox())!;
  const y = at.y + at.height / 2;
  await page.mouse.move(at.x + at.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * part, y, { steps: 5 });
  await page.mouse.up();
}

test("a crop and a look are the same in the export", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  const plain = await picture(page);
  await cropLeft(page, 0.4);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Crop" })).toBeHidden();
  const cropped = await picture(page);
  expect(cropped).not.toBe(plain);
  await undo(page);
  await expect.poll(() => picture(page)).toBe(plain);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => picture(page)).toBe(cropped);

  await inspector(page).getByRole("button", { name: "Look" }).click();
  await page.locator("[data-look=sepia]").click();
  await slide(page, "Vignette", 60);
  await slide(page, "Blur", 20);
  await inspector(page).getByRole("button", { name: "Edges and shadow" }).click();
  await slide(page, "Corners", 12);
  await slide(page, "Border", 3);
  await inspector(page).getByLabel("Size, in percent").fill("80");
  await page.keyboard.press("Enter");
  await surface(page).focus();
  await page.keyboard.press("Shift+H");
  // a second of it is enough to look at; the arrows would move what is chosen
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("w");
  await expect(page.locator("[data-length]")).toHaveText(/00:01:00/);
  const bytes = await exported(page);
  const FRAMES = [2, 25];
  await keepFrames(page, bytes, FRAMES);
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  for (let now = 0; now < 2; now++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => far(page, 2)).toBeLessThan(2.5);
  for (let now = 0; now < 23; now++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => far(page, 25)).toBeLessThan(2.5);
  // and neither would pass for the picture without them
  await clips(page)
    .first()
    .click({ position: { x: 60, y: 30 } });
  await page.locator("[data-look=none]").click();
  await expect.poll(() => far(page, 25)).toBeGreaterThan(4);
  await undo(page);
  await expect.poll(() => far(page, 25)).toBeLessThan(2.5);
  await surface(page).focus();
  await page.keyboard.press("c");
  await page.getByRole("group", { name: "Crop" }).getByText("Reset").click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect.poll(() => far(page, 25)).toBeGreaterThan(4);
});

test("escape leaves a crop as it was, and what falls outside is kept", async ({ page }) => {
  await start(page);
  const plain = await picture(page);
  await cropLeft(page, 0.5);
  await page.keyboard.press("Escape");
  await expect.poll(() => picture(page)).toBe(plain);
  await cropLeft(page, 0.5);
  await page.keyboard.press("Enter");
  await expect.poll(() => picture(page)).not.toBe(plain);
  // opened again, the whole picture is there to take it back
  await page.keyboard.press("c");
  await page.getByRole("group", { name: "Crop" }).getByText("Reset").click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect.poll(() => picture(page)).toBe(plain);
});

test("clips are boxed in, grouped, frozen and marked from the keyboard", async ({ page }) => {
  await open(page);
  const files = [await footage(page), await footage(page, "wood.mp4", "#c05020")];
  await page.getByLabel("Choose media to import").setInputFiles(files);
  await expect(clips(page)).toHaveCount(2);
  const lane = (await page.locator("[data-kind=visual]").first().boundingBox())!;
  await page.mouse.move(lane.x + 90, lane.y + lane.height + 70);
  await page.mouse.down();
  await page.mouse.move(lane.x + lane.width * 0.6, lane.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("[data-clip][aria-pressed=true]")).toHaveCount(2);
  await page.keyboard.press("Control+g");
  await page.keyboard.press("Escape");
  await clips(page)
    .nth(1)
    .click({ position: { x: 100, y: 30 } });
  await expect(page.locator("[data-clip][aria-pressed=true]")).toHaveCount(2);
  await page.keyboard.press("Control+Shift+g");
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await expect(page.locator("[data-clip][aria-pressed=true]")).toHaveCount(1);

  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("h");
  await expect(clips(page)).toHaveCount(4);
  await expect(page.locator("[data-length]")).toHaveText(/00:10:00/);
  await page.keyboard.press("m");
  await page.locator("[data-marker]").click();
  await page.getByLabel("Name of the marker").fill("Chorus");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-marker]")).toHaveText("Chorus");
  await undo(page);
  await undo(page);
  await undo(page);
  await expect(clips(page)).toHaveCount(2);
});

test("settings are pasted without the clip", async ({ page }) => {
  await start(page);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await page.keyboard.press("Control+d");
  await expect(clips(page)).toHaveCount(2);
  await inspector(page).getByLabel("Bottom right corner").click();
  await expect(inspector(page).getByLabel("Size, in percent")).toHaveValue("34");
  await page.keyboard.press("Control+c");
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await expect(inspector(page).getByLabel("Size, in percent")).toHaveValue("100");
  await page.keyboard.press("Control+Shift+v");
  await expect(inspector(page).getByLabel("Size, in percent")).toHaveValue("34");
  await expect(clips(page)).toHaveCount(2);
});

test("a part is looped, and played through faster and backwards", async ({ page }) => {
  await start(page);
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("i");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("o");
  await expect(page.locator("[data-range]")).toBeVisible();
  const at = () =>
    page.locator("[data-time]").evaluate((e) => {
      const [m, s, f] = e.textContent!.split(":").map(Number);
      return (m! * 60 + s!) * 30 + f!;
    });
  await page.keyboard.press("l");
  const seen: number[] = [];
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(150);
    seen.push(await at());
  }
  expect(Math.min(...seen)).toBeGreaterThanOrEqual(30);
  expect(Math.max(...seen)).toBeLessThanOrEqual(62);
  expect(seen.some((f, i) => i > 0 && f < seen[i - 1]!)).toBe(true);
  await page.keyboard.press("k");
  await page.keyboard.press("Shift+X");
  await expect(page.locator("[data-range]")).toBeHidden();
  await page.keyboard.press("End");
  await page.keyboard.press("j");
  await expect.poll(at, { timeout: 4000 }).toBeLessThan(90);
  await page.keyboard.press("k");
  const rest = await at();
  await page.waitForTimeout(200);
  expect(await at()).toBe(rest);
});

test("another shape keeps footage filling the frame", async ({ page }) => {
  await start(page);
  await page.keyboard.press("Escape");
  await inspector(page).getByText("9:16", { exact: true }).click();
  await expect(inspector(page).getByText("1080 × 1920")).toBeVisible();
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await expect(inspector(page).getByLabel("Size, in percent")).not.toHaveValue("100");
  await undo(page);
  await page.keyboard.press("Escape");
  await expect(inspector(page).getByText("1920 × 1080")).toBeVisible();
});

test("every panel and the crop can be read out", async ({ page }) => {
  await start(page);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  for (const name of ["Look", "Edges and shadow", "Green screen"])
    await inspector(page).getByRole("button", { name }).click();
  await page.getByText("Take one colour away").click();
  await page.keyboard.press("m");
  const serious = async () =>
    (
      await new AxeBuilder({ page })
        .include("aside[aria-label=Inspector]")
        .include("main")
        .include("[aria-label=Timeline]")
        .analyze()
    ).violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes[0]?.html}`);
  expect(await serious()).toEqual([]);
  await surface(page).focus();
  await page.keyboard.press("c");
  await expect(page.getByRole("group", { name: "Crop" })).toBeVisible();
  expect(await serious()).toEqual([]);
});

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
test.describe("on a phone", () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
  test("a crop is a tap away, and the rest is behind one button", async ({ page }) => {
    await start(page);
    const plain = await picture(page);
    await clips(page).first().tap();
    const bar = page.getByRole("toolbar", { name: "Quick settings" });
    await bar.getByLabel("Crop").tap();
    await page.getByRole("group", { name: "Crop" }).getByText("9:16").tap();
    await page.getByRole("button", { name: "Done" }).tap();
    await expect.poll(() => picture(page)).not.toBe(plain);
    await page.locator("[data-ruler]").tap({ position: { x: 60, y: 10 } });
    await page.getByLabel("More tools").tap();
    await page.getByRole("menuitem", { name: "Freeze frame" }).tap();
    await expect(clips(page)).toHaveCount(3);
    await bar.getByLabel("All settings").tap();
    const sheet = page.getByRole("complementary", { name: "Adjust" });
    await sheet.getByRole("button", { name: "Look" }).tap();
    const before = await picture(page);
    await page.locator("[data-look=noir]").tap();
    await expect.poll(() => picture(page)).not.toBe(before);
  });
});
