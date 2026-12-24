import { expect, type Page } from "@playwright/test";
import { test } from "./settings-open";

// a solid red png made in the browser, so no binary fixture is needed
const png = (page: Page) =>
  page.evaluate(async () => {
    const c = new OffscreenCanvas(400, 200);
    const g = c.getContext("2d")!;
    g.fillStyle = "#ff0000";
    g.fillRect(0, 0, 400, 200);
    const b = await c.convertToBlob({ type: "image/png" });
    return [...new Uint8Array(await b.arrayBuffer())];
  });

const centre = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas[aria-label='Design canvas']")!;
    const d = c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1).data;
    return [...d.slice(0, 3)];
  });

test("upload an image, see it on the canvas, keep it after reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/app/d/e2e-upload-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Uploads" }).click();
  const panel = page.getByRole("region", { name: "Insert" });
  await expect(panel.getByText("No uploads yet")).toBeVisible();

  const buffer = Buffer.from(await png(page));
  await panel
    .getByLabel("Choose images to upload")
    .setInputFiles({ name: "red.png", mimeType: "image/png", buffer });
  await expect(page.getByLabel("Inspector").getByRole("heading", { name: "red" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Add red.png" })).toBeVisible();
  await expect.poll(() => centre(page)).toEqual([255, 0, 0]);

  // a non image is refused with a reason
  await panel
    .getByLabel("Choose images to upload")
    .setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
  await expect(page.getByText("is not a PNG, JPG, WebP, GIF or AVIF image")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect.poll(() => centre(page)).toEqual([255, 0, 0]);
  expect(errors).toEqual([]);
});

test("drop an image file on the canvas", async ({ page }) => {
  await page.goto(`/app/d/e2e-drop-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const bytes = await png(page);
  const box = (await page.getByLabel("Design canvas").boundingBox())!;
  const dt = await page.evaluateHandle((b) => {
    const d = new DataTransfer();
    d.items.add(new File([new Uint8Array(b)], "drop.png", { type: "image/png" }));
    return d;
  }, bytes);
  const at = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
  await page.dispatchEvent("main", "dragover", { dataTransfer: dt, ...at });
  await page.dispatchEvent("main", "drop", { dataTransfer: dt, ...at });
  await expect(page.getByLabel("Inspector").getByRole("heading", { name: "drop" })).toBeVisible();
});
