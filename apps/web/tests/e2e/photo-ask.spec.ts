import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { GRASS, layers, openPhoto, ready, SKY, seen, shows } from "./photo-kit";

const panel = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Panels" }).getByRole("button", { name }).click();
async function ask(page: Page, words: string) {
  const box = page.getByPlaceholder(/^(Describe a change or a look|Change the selected area)$/);
  await box.fill(words);
  await box.press("Enter");
}
async function done(page: Page, label: string) {
  const log = page.getByRole("log");
  await expect(log.getByText("Done. (offline model)").last()).toBeVisible({ timeout: 20_000 });
  await expect(log.getByText(label).first()).toBeVisible();
}

const MADE = "https://res.cloudinary.com/demo/image/upload/s--x--/e_background_removal/v1/a.png";
// a cloud that is only pretend: it hands back a green picture, twice as wide when asked to expand
async function cloud(page: Page, wide = false) {
  const body = await page.evaluate(async (wide) => {
    const c = new OffscreenCanvas(wide ? 1200 : 600, 400);
    const g = c.getContext("2d")!;
    g.fillStyle = "#20c040";
    g.fillRect(wide ? 300 : 150, 100, wide ? 600 : 300, 200);
    return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())];
  }, wide);
  const url = "https://res.cloudinary.com/demo/image/upload/v1/arture/a.png";
  const asset = { id: "a", url, sha256: "0".repeat(64), mime: "image/png", bytes: 1 };
  const kept = { ...asset, width: 600, height: 400, name: "a", createdAt: "" };
  await page.route("**/api/uploads/sign", (r) =>
    r.fulfill({ json: { ok: true, done: true, asset: kept } }),
  );
  await page.route("**/api/images/edit", (r) => r.fulfill({ json: { ok: true, url: MADE } }));
  await page.route(MADE, (r) =>
    r.fulfill({
      headers: { "access-control-allow-origin": "*" },
      contentType: "image/png",
      body: Buffer.from(body),
    }),
  );
}

test("the agent looks, betters the light in two places and is taken back", async ({ page }) => {
  await openPhoto(page);
  await panel(page, "Ask Arture");
  await ask(page, "Make it look its best");
  await done(page, "Better light");
  await expect(layers(page)).toHaveCount(2);
  // darker above, lighter below
  await expect.poll(async () => (await seen(page, 0.5, 0.05))[1]! < SKY[1]! - 8).toBe(true);
  await expect.poll(async () => (await seen(page, 0.5, 0.9))[1]! > GRASS[1]! + 8).toBe(true);
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(layers(page)).toHaveCount(1);
  await shows(page, [0.5, 0.05], SKY);
  await shows(page, [0.5, 0.9], GRASS);
});

test("it sets a title on a dark edge, and crops", async ({ page }) => {
  await openPhoto(page);
  await panel(page, "Ask Arture");
  await ask(page, "Open late");
  await done(page, "Add a title");
  await expect(layers(page)).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Layers" }).getByText("Open late")).toBeVisible();
  await shows(page, [0.03, 0.1], SKY);
  await expect.poll(async () => (await seen(page, 0.03, 0.97))[1]! < 90).toBe(true);
  await ask(page, "Crop it for a post");
  await expect(page.getByRole("button", { name: "320 × 400" })).toBeVisible({ timeout: 20_000 });
});

test("the background goes at a press or a word, and comes back", async ({ page }) => {
  await openPhoto(page);
  await cloud(page);
  await page.getByRole("button", { name: "Remove background" }).click();
  await expect(page.getByText("Background removed.")).toBeVisible();
  await shows(page, [0.5, 0.5], [32, 192, 64]);
  await expect(layers(page)).toHaveCount(1);
  await page.keyboard.press("ControlOrMeta+z");
  await shows(page, [0.5, 0.2], SKY);
  await panel(page, "Ask Arture");
  await ask(page, "Remove the background");
  await done(page, "Retouched the photo");
  await shows(page, [0.5, 0.5], [32, 192, 64]);
});

test("the subject is selected, and can be masked", async ({ page }) => {
  await openPhoto(page);
  await cloud(page);
  await panel(page, "Ask Arture");
  const act = async (words: string, name: string) => {
    await page.getByRole("button", { name: "Search actions" }).click();
    const search = page.getByPlaceholder("Search actions");
    await search.fill(words);
    await expect(page.getByRole("option", { name })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(search).toHaveCount(0);
  };
  await act("subject", "Select the subject");
  await expect(page.getByText("Selected area")).toBeVisible();
  await act("show only", "Show only this, with a mask");
  await shows(page, [0.5, 0.45], SKY);
  await expect.poll(async () => (await seen(page, 0.05, 0.05))[2]! !== SKY[2]).toBe(true);
});

test("new edges make the picture larger round what was there", async ({ page }) => {
  await openPhoto(page);
  await cloud(page, true);
  await page.getByRole("button", { name: "Expand" }).click();
  await page.getByRole("button", { name: "16:9" }).click();
  await expect(page.getByText("Photo expanded.")).toBeVisible();
  await expect(page.getByRole("button", { name: "1200 × 400" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByRole("button", { name: "600 × 400" })).toBeVisible();
});

test("an empty photo is begun by the agent, and a version is brought back", async ({ page }) => {
  await page.goto(`/app/p/e2e-${crypto.randomUUID()}`);
  await expect(page.getByRole("button", { name: /Choose a photo/ })).toBeVisible();
  await panel(page, "Ask Arture");
  await ask(page, "A blank picture");
  await expect(layers(page)).toHaveCount(2, { timeout: 20_000 });
  await panel(page, "History");
  const side = page.getByRole("complementary", { name: "History" });
  await side.getByRole("button", { name: "Save this version" }).click();
  await page.keyboard.press("Enter");
  await layers(page).first().click();
  await page.keyboard.press("Delete");
  await expect(layers(page)).toHaveCount(1);
  await side.getByText("Saved by hand").hover();
  await side.getByRole("button", { name: "Restore Saved by hand" }).click();
  await expect(layers(page)).toHaveCount(2);
  await page.reload();
  await ready(page);
  await expect(layers(page)).toHaveCount(2);
});

for (const scheme of ["light", "dark"] as const)
  test(`the conversation has no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await openPhoto(page);
    await panel(page, "Ask Arture");
    await expect(page.getByRole("button", { name: /Put a title on it/ })).toBeVisible();
    // the ideas come in one after the other
    await page.waitForTimeout(900);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });

test("it presses the editor's own buttons, and says which ones it cannot", async ({ page }) => {
  await openPhoto(page);
  await panel(page, "Ask Arture");
  await ask(page, "do mirror-y");
  await shows(page, [0.5, 0.05], GRASS);
  await ask(page, "do picture-size");
  await expect(page.getByRole("log").getByText(/only the person can do/)).toBeVisible();
});
