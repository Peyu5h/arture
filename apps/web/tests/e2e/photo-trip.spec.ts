import { expect, type Page } from "@playwright/test";
import { layers, near, photo, ready, SKY, stroke } from "./photo-kit";
import { test } from "./settings-open";

const RED = [224, 32, 32];
// the design's colour in its sky, away from the middle where the photo's halves meet
const sky = (page: Page, colour: number[]) =>
  expect
    .poll(async () => {
      const seen = await page.getByLabel("Design canvas").evaluate((el) => {
        const c = el as HTMLCanvasElement;
        const { data } = c.getContext("2d")!.getImageData(c.width / 2, c.height * 0.42, 1, 1);
        return [...data.slice(0, 3)];
      });
      return near(seen, colour, 12);
    })
    .toBe(true);
const toPhoto = async (page: Page) => {
  await page.getByLabel("Design canvas").click();
  await page.getByRole("button", { name: "Open in photo editor" }).click();
  await expect(page).toHaveURL(/\/app\/p\//);
  await ready(page);
};

test("a picture of a design is edited in the photo editor and comes back in its place", async ({
  page,
}) => {
  await page.goto("/app");
  await page.getByLabel("Choose files to import").setInputFiles(await photo(page));
  await expect(page).toHaveURL(/\/app\/d\//);
  const design = page.url();
  await sky(page, SKY);

  await toPhoto(page);
  await page.keyboard.press("u");
  await page.getByLabel("Colour", { exact: true }).fill("#e02020");
  await stroke(page, [0.1, 0.1], [0.9, 0.9]);
  await expect(layers(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Use in design" }).click();

  await expect(page).toHaveURL(design);
  await sky(page, RED);
  await page.getByRole("button", { name: "Undo" }).click();
  await sky(page, SKY);
  await page.getByRole("button", { name: "Redo" }).click();
  await sky(page, RED);

  // with the layers it was left with
  await toPhoto(page);
  await expect(layers(page)).toHaveCount(2);
});
