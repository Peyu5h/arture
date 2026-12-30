import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { test } from "./settings-open";

const kind = (page: Page, name: string) => page.getByRole("tab", { name }).click();
const starts = (page: Page) => page.getByRole("region", { name: /^Start with/ });
const picture = (page: Page) =>
  page.evaluate(async () => {
    const c = new OffscreenCanvas(600, 300);
    const g = c.getContext("2d")!;
    g.fillStyle = "#00ff00";
    g.fillRect(0, 0, 600, 300);
    return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())];
  });
const givePhoto = async (page: Page) => {
  const buffer = Buffer.from(await picture(page));
  await page
    .locator("input[aria-label='Choose a photo']")
    .setInputFiles({ name: "green.png", mimeType: "image/png", buffer });
};
const size = async (page: Page, w: number, h: number) => {
  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByLabel("W", { exact: true })).toHaveValue(String(w));
  await expect(inspector.getByLabel("H", { exact: true })).toHaveValue(String(h));
};

test("blank canvases come in groups, and print sizes with bleed", async ({ page }) => {
  await page.goto("/app");
  const area = starts(page);
  for (const [group, one] of [
    ["Social", /Tall pin/],
    ["Slides", /Classic/],
    ["Ads", /Skyscraper/],
  ] as const) {
    await area.getByRole("button", { name: group, exact: true }).click();
    await expect(area.getByRole("button", { name: one })).toBeVisible();
  }
  await area.getByRole("button", { name: "Print", exact: true }).click();
  await area.getByLabel("Add 3 mm bleed").check();
  await area.getByRole("button", { name: "A4 216 × 303 mm" }).click();
  await expect(page).toHaveURL(/\/app\/d\//);
  await size(page, 816, 1145);

  // as large on paper as it says, with the cut marked for the printer
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "PDF", exact: true }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const pdf = await PDFDocument.load(await readFile(await (await file).path()));
  const mm = (pt: number) => Math.round((pt / 72) * 25.4);
  const { width, height } = pdf.getPage(0).getSize();
  expect([mm(width), mm(height)]).toEqual([216, 303]);
  const trim = pdf.getPage(0).getTrimBox();
  expect([mm(trim.width), mm(trim.height)]).toEqual([210, 297]);
});

test("a size of one's own in millimetres is made, and offered again", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.getByRole("menuitem", { name: "Your own size" }).click();
  const form = page.getByRole("form", { name: "Your own size" });
  await form.getByRole("radio", { name: "mm", exact: true }).click();
  await form.getByLabel("Width", { exact: true }).fill("99");
  await form.getByLabel("Height", { exact: true }).fill("0");
  await expect(form.getByRole("button", { name: "Create" })).toBeDisabled();
  await form.getByLabel("Height", { exact: true }).fill("210");
  await expect(form.getByText("374 × 794 pixels")).toBeVisible();
  await form.getByLabel("Height", { exact: true }).press("Enter");
  await size(page, 374, 794);
  await page.getByRole("link", { name: "All designs" }).click();
  await starts(page).getByRole("button", { name: "Your own", exact: true }).click();
  await expect(page.getByRole("button", { name: "99 × 210 mm" })).toBeVisible();
});

test("slides open upright, and an outline becomes slides", async ({ page }) => {
  await page.goto("/app?make=slides");
  await starts(page)
    .getByRole("button", { name: /Upright/ })
    .click();
  await expect(page.locator("[data-slide]")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Present", exact: true })).toBeVisible();
  await page.goto("/app?make=slides");
  await starts(page)
    .getByRole("button", { name: /Outline/ })
    .click();
  const box = page.getByLabel("Outline for the slides");
  await expect(box).toBeFocused();
  await page.keyboard.type("Why trees");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Where they fail");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/d\//);
  await expect(page.getByText(/Slides from this outline/)).toBeVisible();
});

test("a video opens in its shape, and what was asked for goes to Arture", async ({ page }) => {
  await page.goto("/app");
  await kind(page, "Video");
  await starts(page)
    .getByRole("button", { name: /Square/ })
    .click();
  await expect(page).toHaveURL(/\/app\/v\//);
  await expect(page.getByLabel("Inspector").getByText("1080 × 1080")).toBeVisible();
  await page.goto("/app?make=video&prompt=A%20countdown");
  await page.getByRole("combobox", { name: "How long" }).click();
  await page.getByRole("option", { name: "15 seconds" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/v\//);
  await expect(page.getByLabel("Inspector").getByText("1080 × 1920")).toBeVisible();
  await expect(page.getByText(/A countdown\s+Length: 15 seconds/)).toBeVisible();
});

test("a document opens filled in, or with the text it was given", async ({ page }) => {
  await page.goto("/app");
  await kind(page, "Doc");
  await starts(page)
    .getByRole("button", { name: /Proposal/ })
    .click();
  await expect(page).toHaveURL(/\/app\/w\//);
  await expect(page.getByRole("heading", { name: "What you get" })).toBeVisible();
  await page.goto("/app?make=doc");
  await page.getByLabel("Text for the document").fill("Party list\n- cups\n- lemons");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator(".doc-title")).toHaveValue("Party list");
  await expect(page.getByRole("listitem").filter({ hasText: "lemons" })).toBeVisible();
});

test("a photo is cropped to a size, or opens with the tool it came for", async ({ page }) => {
  await page.goto("/app");
  await kind(page, "Photo");
  await givePhoto(page);
  const area = starts(page);
  await expect(area.getByRole("button", { name: /Your photo/ })).toBeVisible();
  await area.getByRole("button", { name: /Crop to a size/ }).click();
  await area.getByRole("button", { name: /Story or reel/ }).click();
  await size(page, 1080, 1920);

  await page.goto("/app?make=photo");
  await givePhoto(page);
  await area.getByRole("button", { name: /Edit it/ }).click();
  await expect(page).toHaveURL(/\/app\/p\//);
  await expect(page.getByRole("slider", { name: "Exposure" })).toBeVisible();
});

test("the photo chooser goes on with what was tapped before", async ({ page }) => {
  await page.route("**/api/photos/edit", (r) => r.fulfill({ status: 503, body: "{}" }));
  await page.goto("/app?make=photo");
  const buffer = Buffer.from(await picture(page));
  const chooser = page.waitForEvent("filechooser");
  await starts(page)
    .getByRole("button", { name: /Remove background/ })
    .click();
  await (await chooser).setFiles({ name: "green.png", mimeType: "image/png", buffer });
  await expect(page).toHaveURL(/\/app\/d\//);
  await expect(page.getByLabel("Inspector").getByRole("button", { name: "Expand" })).toBeVisible();
});

test("on a phone every kind fits the screen and opens with a tap", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/app");
  for (const name of ["Slides", "Video", "Doc", "Photo", "Design"]) {
    await page.getByRole("tab", { name }).tap();
    await expect(starts(page).getByRole("listitem").first()).toBeVisible();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, name).toBeLessThanOrEqual(390);
  }
  await starts(page)
    .getByRole("button", { name: /Post 1080/ })
    .tap();
  await expect(page).toHaveURL(/\/app\/d\//);
  await context.close();
});
