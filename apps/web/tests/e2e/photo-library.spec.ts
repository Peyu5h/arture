import { expect, type Page, test } from "@playwright/test";
import { GRASS, layers, near, photo, ready, SKY, seen } from "./photo-kit";

const shows = (page: Page, at: [number, number], size: [number, number], colour: number[]) =>
  expect.poll(async () => near(await seen(page, ...at, size), colour, 4)).toBe(true);
async function open(page: Page, file?: string) {
  const id = `e2e-${crypto.randomUUID()}`;
  if (file)
    await page.addInitScript(
      ([k, v]) => sessionStorage.setItem(k!, v!),
      [`arture:first:${id}`, file],
    );
  await page.goto(`/app/p/${id}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}

test("a ready picture is found by what it is for and opens as layers", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "All templates" }).click();
  const library = page.getByRole("dialog", { name: "Templates" });
  await library.getByLabel("Search templates").fill("tell people i am away");
  await expect(library.getByRole("listitem").first()).toContainText("Away for a while");
  await library.getByRole("listitem").first().getByRole("button").click();
  await expect(page.getByText("1080 × 1920")).toBeVisible();
  await expect(page.getByLabel("Photo title")).toHaveValue("Away for a while");
  await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeDisabled();
});

test("what is half see-through keeps its colour", async ({ page }) => {
  await open(page, "launch");
  // the ground runs out over the picture, and is no lighter where it ends
  await ready(page);
  for (const x of [0.1, 0.24, 0.27]) await shows(page, [x, 0.06], [1920, 1080], [243, 239, 230]);
});

test("the agent begins from a ready picture", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const box = page.getByLabel("Message Arture");
  await box.fill("template use rent");
  await box.press("Enter");
  await expect(page.getByText("1080 × 1350")).toBeVisible();
  await expect(page.getByText("Done.")).toBeVisible();
});

test("a picture is swapped for another that fills its frame", async ({ page }) => {
  await open(page, "rent");
  await expect(page.getByText("1080 × 1350")).toBeVisible();
  await layers(page).filter({ hasText: "Photo" }).click();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search actions").fill("swap the picture");
  const picker = page.waitForEvent("filechooser");
  await page.getByRole("option", { name: "Swap the picture" }).click();
  await (await picker).setFiles(await photo(page));
  const size: [number, number] = [1080, 1350];
  await shows(page, [0.1, 0.1], size, SKY);
  await shows(page, [0.9, 0.6], size, GRASS);
  // it stays inside its frame
  await shows(page, [0.02, 0.3], size, [244, 241, 234]);
});
