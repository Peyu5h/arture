import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { GRASS, layers, near, openPhoto, ready, SKY, seen, shows, stroke } from "./photo-kit";

const names = (page: Page) =>
  page.getByRole("region", { name: "Layers" }).locator("[aria-pressed]");
const rowNames = async (page: Page) =>
  (await names(page).allInnerTexts()).map((t) => t.trim()).filter(Boolean);

test("a photo goes to a Photoshop file and comes back with its layers", async ({ page }) => {
  await openPhoto(page);
  await page.keyboard.press("u");
  await page.getByLabel("Colour", { exact: true }).fill("#e02020");
  await stroke(page, [0.1, 0.1], [0.9, 0.9]);
  // the right half of it is masked away
  await page.keyboard.press("m");
  await stroke(page, [0.02, 0.02], [0.5, 0.98]);
  await page.getByRole("button", { name: "Add a mask" }).click();
  await shows(page, [0.3, 0.3], [224, 32, 32]);
  await shows(page, [0.7, 0.3], SKY);

  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("radio", { name: "PSD" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PSD" }).click();
  const file = await (await download).path();
  expect((await download).suggestedFilename()).toBe("field.psd");

  await page.goto("/app");
  await page.getByLabel("Choose files to import").setInputFiles({
    name: "poster.psd",
    mimeType: "image/vnd.adobe.photoshop",
    buffer: await readFile(file),
  });
  await expect(page).toHaveURL(/\/app\/p\//);
  await expect(page.getByLabel("Photo title")).toHaveValue("poster");
  await expect(layers(page)).toHaveCount(2);
  await ready(page);
  expect(await rowNames(page)).toEqual(["Rectangle", "field"]);
  await shows(page, [0.3, 0.3], [224, 32, 32]);
  await shows(page, [0.7, 0.3], SKY);
  // the mask is still one
  await page.getByRole("button", { name: "Rectangle", exact: true }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Leave the mask out" }).click();
  await shows(page, [0.7, 0.3], [224, 32, 32]);
  expect(near(await seen(page, 0.95, 0.95), GRASS)).toBe(true);
});

test("a file that is no Photoshop file is refused in words", async ({ page }) => {
  await page.goto("/app");
  await page.getByLabel("Choose files to import").setInputFiles({
    ...{ name: "broken.psd", mimeType: "image/vnd.adobe.photoshop" },
    buffer: Buffer.from("not really one, only by its name"),
  });
  await expect(page.getByText("This is not a Photoshop file.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Choose a photo/ })).toBeVisible();
});
