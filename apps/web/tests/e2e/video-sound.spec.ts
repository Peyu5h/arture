import { expect, type Page, test } from "@playwright/test";
import { clips, exported, saved, start } from "./video-kit";

const inspector = (page: Page) => page.getByLabel("Inspector", { exact: true });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();
const pick = (page: Page, n = 0) =>
  clips(page)
    .nth(n)
    .click({ position: { x: 40, y: 20 } });

// ten seconds of a drum that hits every half second
function drums() {
  const rate = 16_000;
  const data = new Int16Array(rate * 10);
  for (let i = 0; i < data.length; i++) {
    const t = (i / rate) % 0.5;
    data[i] = Math.sin(i / 8) * 26_000 * Math.exp(-t * 22);
  }
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + data.byteLength, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(data.byteLength, 40);
  return {
    name: "drums.wav",
    mimeType: "audio/wav",
    buffer: Buffer.concat([head, Buffer.from(data.buffer)]),
  };
}

test("noise is taken out of a clip, and put back", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page);
  await pick(page);
  const box = inspector(page).getByRole("checkbox", { name: "Take out the noise" });
  await box.click();
  await expect(box).toBeChecked({ timeout: 60_000 });
  await expect(page.locator("[data-length]")).toHaveText(/00:04:00/);
  await saved(page);
  await page.reload();
  await pick(page);
  await expect(box).toBeChecked();
  expect((await exported(page)).length).toBeGreaterThan(1000);
  await pick(page);
  await box.uncheck();
  await expect(box).not.toBeChecked();
  await undo(page);
  await pick(page);
  await expect(box).toBeChecked();
});

test("shots are cut to the beat of the music", async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);
  await page.getByLabel("Choose media to import").setInputFiles(drums());
  await page.getByRole("button", { name: "Add drums.wav to the timeline" }).click();
  await expect(clips(page)).toHaveCount(2);
  const stage = page.locator("[data-stage]");
  await stage.focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  for (let i = 0; i < 2; i++) await page.keyboard.press("Shift+ArrowRight");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await pick(page);
  await page.keyboard.press("s");
  await expect(clips(page)).toHaveCount(3);
  const music = clips(page).and(page.getByLabel(/drums/));
  await music.click({ position: { x: 40, y: 15 } });
  const beat = inspector(page).getByRole("checkbox", { name: "Show the beat" });
  await beat.click();
  await expect(beat).toBeChecked({ timeout: 20_000 });
  await inspector(page).getByRole("button", { name: "Cut the shots to the beat" }).click();
  await pick(page);
  await expect(inspector(page).getByLabel("Length, in seconds")).toHaveValue(/^2(\.0\d?)?$/);
});

test("a locked track can not be changed", async ({ page }) => {
  await start(page);
  await pick(page);
  const row = page.locator("[data-track]").filter({ has: clips(page) });
  await row.getByRole("button", { name: /^Lock / }).click();
  await expect(row.getByRole("button", { name: /^Lock / })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Delete");
  await expect(clips(page)).toHaveCount(1);
  await expect(inspector(page).getByRole("heading", { name: "Project" })).toBeVisible();
  await row.getByRole("button", { name: /^Lock / }).click();
  await pick(page);
  await page.keyboard.press("Delete");
  await expect(clips(page)).toHaveCount(0);
});

test("an earlier version of a video comes back", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page.getByRole("button", { name: "Save this version" }).click();
  await page.getByLabel("Name of this version").fill("One clip");
  await page.keyboard.press("Enter");
  await expect(page.getByText("One clip")).toBeVisible();
  await pick(page);
  await page.keyboard.press("Delete");
  await expect(clips(page)).toHaveCount(0);
  await page.getByText("One clip", { exact: true }).hover();
  await page.getByRole("button", { name: "Restore One clip" }).click();
  await expect(clips(page)).toHaveCount(1);
});
