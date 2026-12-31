import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { accessible, at, oneSecond, start } from "./video-kit";

async function save(page: Page, kind: string, button: string, size?: string) {
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: kind }).click();
  if (size) await page.getByRole("radio", { name: size }).click();
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: button }).click();
  const file = await saved;
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}

test("the frame at the playhead is saved as a picture", async ({ page }) => {
  await start(page);
  await at(page, 40);
  const { name, bytes } = await save(page, "Picture", "Export PNG", "4K");
  expect(name).toMatch(/0\.01\.png$/);
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([3840, 2160]);
  // the bar in the footage tells the frame: it is 5 of 640 further along each time
  const bar = await page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(640, 360).getContext("2d")!;
    c.drawImage(bmp, 0, 0, 640, 360);
    const row = c.getImageData(0, 180, 640, 1).data;
    const lit = Array.from({ length: 640 }, (_, x) => x).filter((x) => row[x * 4]! > 160);
    return (lit.reduce((a, b) => a + b, 0) / lit.length - 20) / 5;
  }, bytes.toString("base64"));
  expect(Math.round(bar)).toBe(40);
});

test("what is heard is saved on its own", async ({ page }) => {
  await start(page);
  await oneSecond(page);
  const { name, bytes } = await save(page, "Sound", "Export WAV");
  expect(name).toMatch(/\.wav$/);
  const heard = await page.evaluate(async (b64) => {
    const data = await (await fetch(`data:audio/wav;base64,${b64}`)).arrayBuffer();
    const sound = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(data);
    return { seconds: sound.duration, peak: Math.max(...sound.getChannelData(0).map(Math.abs)) };
  }, bytes.toString("base64"));
  expect(heard.seconds).toBeCloseTo(1, 2);
  expect(heard.peak).toBeGreaterThan(0.05);
});

test("a browser without graphics acceleration says what is left out", async ({ page }) => {
  await page.addInitScript(() => {
    const own = OffscreenCanvas.prototype.getContext;
    OffscreenCanvas.prototype.getContext = function (this: OffscreenCanvas, kind: string) {
      return kind === "webgl2" ? null : own.call(this, kind as "2d");
    } as typeof own;
  });
  await start(page);
  await page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: "Effects" })
    .click();
  await expect(page.getByText("Turn on graphics acceleration")).toBeVisible();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(page.getByText("Graphics acceleration is off")).toBeVisible();
});

test("the export menu can be read out", async ({ page }) => {
  await start(page);
  await accessible(page, ["[role=dialog]"], () =>
    page.getByRole("button", { name: "Export", exact: true }).click(),
  );
});
