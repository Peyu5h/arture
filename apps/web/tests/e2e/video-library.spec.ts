import { expect, type Page, test } from "@playwright/test";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);
const clips = (page: Page, type = "") =>
  page.locator(type ? `[data-clip][data-type=${type}]` : "[data-clip]");
const shelf = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Insert" })
    .getByRole("button", { name, exact: true })
    .first()
    .click();
// a control on the left of the page, out of the way of the timeline's own keys
const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click();

async function open(page: Page, files = 0) {
  await page.goto(`/app/v/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByText("Start with a clip")).toBeVisible();
  if (!files) return;
  await page.getByLabel("Choose media to import").setInputFiles(
    // apart in size, or they would be one and the same file
    Array.from({ length: files }, (_, i) => ({
      name: `photo-${i}.png`,
      mimeType: "image/png",
      buffer: Buffer.concat([PNG, Buffer.alloc(i)]),
    })),
  );
  await expect(clips(page)).toHaveCount(files);
}

test("a title is found, added, reworded as one thing and undone", async ({ page }) => {
  await open(page);
  await shelf(page, "Text");
  await page.getByLabel("Search titles").fill("interview");
  await page.getByRole("button", { name: "Add Name with a bar" }).click();
  await expect(clips(page, "text")).toHaveCount(2);
  const words = page.getByLabel("Words 1");
  await words.fill("Mara Lind");
  await words.blur();
  await expect(clips(page, "text").and(page.getByLabel(/Mara Lind/))).toHaveCount(1);
  await undo(page);
  await undo(page);
  await expect(clips(page)).toHaveCount(0);
});

test("a transition goes on every cut and off again", async ({ page }) => {
  await open(page, 3);
  await shelf(page, "Transitions");
  await page.getByRole("button", { name: "Add Push up" }).click();
  await page.getByRole("button", { name: /Use on all 2 cuts/ }).click();
  const cuts = page.locator("[data-cut][aria-label^=Push]");
  await expect(cuts).toHaveCount(2);
  await undo(page);
  await expect(cuts).toHaveCount(1);
});

test("a sticker lands on the picture", async ({ page }) => {
  await open(page, 1);
  await shelf(page, "Stickers");
  await page
    .getByRole("complementary", { name: "Stickers and shapes" })
    .getByRole("button", { name: /^Add / })
    .first()
    .click();
  await expect(clips(page)).toHaveCount(2);
  await undo(page);
  await expect(clips(page)).toHaveCount(1);
});

test("music plays, fits the video and is one thing", async ({ page }) => {
  await open(page, 1);
  await shelf(page, "Sounds");
  await page.getByRole("button", { name: "Play Coffee" }).click();
  await expect(page.getByRole("button", { name: "Stop Coffee" })).toBeVisible();
  await page.getByRole("button", { name: "Stop Coffee" }).click();
  const length = page.locator("[data-length]");
  const before = await length.textContent();
  await page.getByRole("button", { name: /^Add Coffee/ }).click();
  await expect(clips(page, "audio")).toHaveCount(1);
  // cut to the picture, not the other way round
  await expect(length).toHaveText(before!);
  await undo(page);
  await expect(clips(page, "audio")).toHaveCount(0);
});
