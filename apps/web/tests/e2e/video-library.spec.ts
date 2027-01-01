import { expect, type Page, test } from "@playwright/test";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);
const PHOTO = { mimeType: "image/png" };
// apart in size, or they would be one and the same file
const apart = (i: number) => Buffer.concat([PNG, Buffer.alloc(i)]);
const clips = (page: Page, type = "") =>
  page.locator(type ? `[data-clip][data-type=${type}]` : "[data-clip]");
const shelf = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Panels" })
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
    Array.from({ length: files }, (_, i) => ({
      ...PHOTO,
      name: `photo-${i}.png`,
      buffer: apart(i),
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

test("a video starts from a template and takes your own pictures", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Start from a template" }).click();
  await page.getByLabel("Search templates").fill("we went to the sea with friends");
  await page.getByRole("button", { name: "Add Weekend reel" }).click();
  await expect(clips(page, "image")).toHaveCount(5);
  await expect(page.locator("[data-length]")).toHaveText(/15/);
  await expect(page.getByRole("status").filter({ hasText: "5 sample pictures" })).toBeVisible();
  await page
    .getByLabel("Choose your own pictures")
    .setInputFiles([0, 1].map((i) => ({ ...PHOTO, name: `mine-${i}.png`, buffer: apart(i) })));
  await expect(page.getByRole("status").filter({ hasText: "3 sample pictures" })).toBeVisible();
  await expect(clips(page, "image")).toHaveCount(5);
  await expect(clips(page, "image").and(page.getByLabel(/mine-1/))).toHaveCount(1);
  await undo(page);
  await expect(page.getByRole("status").filter({ hasText: "5 sample pictures" })).toBeVisible();
});

test("a template picked on the start screen opens as a video", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("tab", { name: "Video" }).click();
  await page.getByRole("button", { name: /^All templates/ }).click();
  const library = page.getByRole("dialog", { name: "Templates" });
  await library.getByLabel("Search templates").fill("explain how to do something");
  await library.getByRole("button", { name: /^Three tips/ }).click();
  await expect(page).toHaveURL(/\/app\/v\//);
  await expect(clips(page, "image")).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Use your own" })).toBeVisible();
});
