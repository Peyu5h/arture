import { expect, test } from "@playwright/test";
import { fullDisk } from "./full-disk";
import {
  GRASS,
  layers,
  near,
  openPhoto,
  photo,
  ready,
  SKY,
  seen,
  shows,
  spot,
  stroke,
} from "./photo-kit";

test("light and looks change the picture, step back and stay after a reload", async ({ page }) => {
  await openPhoto(page);
  await shows(page, [0.5, 0.2], SKY);
  const exposure = page.getByRole("slider", { name: "Exposure" });
  await exposure.fill("40");
  await expect.poll(async () => (await seen(page, 0.5, 0.2))[1]! > SKY[1]! + 15).toBe(true);
  await page.keyboard.press("Control+z");
  await shows(page, [0.5, 0.2], SKY);
  await expect(exposure).toHaveValue("0");

  await page.getByRole("button", { name: "Looks", exact: true }).click();
  await page.getByRole("button", { name: "Black and white" }).click();
  const grey = async () => {
    const [r, g, b] = await seen(page, 0.5, 0.2);
    return Math.abs(r! - g!) < 3 && Math.abs(g! - b!) < 3;
  };
  await expect.poll(grey).toBe(true);
  await page.getByRole("button", { name: "Before the edits" }).click();
  await shows(page, [0.5, 0.2], SKY);
  await page.reload();
  await ready(page);
  await expect.poll(grey).toBe(true);
});

test("strokes are painted, erased, stepped back and kept", async ({ page }) => {
  await openPhoto(page);
  await page.keyboard.press("b");
  await page.getByLabel("Colour", { exact: true }).fill("#e02020");
  await stroke(page, [0.2, 0.25], [0.8, 0.25]);
  await shows(page, [0.5, 0.25], [224, 32, 32]);
  await page.reload();
  await ready(page);
  await shows(page, [0.5, 0.25], [224, 32, 32]);
  await page.keyboard.press("e");
  await stroke(page, [0.5, 0.1], [0.5, 0.4]);
  // the squares behind the picture
  await expect.poll(async () => (await seen(page, 0.5, 0.25))[0]! > 215).toBe(true);
  await page.keyboard.press("Control+z");
  await shows(page, [0.5, 0.25], [224, 32, 32]);
});

test("a spot is healed from what is around it, and clone copies", async ({ page }) => {
  await openPhoto(page);
  expect(near(await seen(page, 0.25, 0.75), GRASS, 40)).toBe(false);
  await page.keyboard.press("j");
  await stroke(page, [0.24, 0.75], [0.26, 0.75]);
  await shows(page, [0.25, 0.75], GRASS);

  await page.keyboard.press("s");
  await page.getByRole("button", { name: "Set the source" }).click();
  await stroke(page, [0.5, 0.2]);
  await stroke(page, [0.5, 0.8], [0.55, 0.8]);
  await shows(page, [0.52, 0.8], SKY);
});

test("only what is selected is painted on, and it can become a layer", async ({ page }) => {
  await openPhoto(page);
  await page.keyboard.press("w");
  await stroke(page, [0.8, 0.8]);
  await expect(page.getByRole("button", { name: "With the selection" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.keyboard.press("Alt+Delete");
  await shows(page, [0.8, 0.8], [28, 28, 28]);
  await shows(page, [0.8, 0.3], SKY);
  await page.keyboard.press("Control+z");
  await shows(page, [0.8, 0.8], GRASS);
  await page.keyboard.press("Control+j");
  await expect(layers(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Hide field" }).last().click();
  await shows(page, [0.8, 0.8], GRASS);
  await expect.poll(async () => (await seen(page, 0.8, 0.3))[0]! > 215).toBe(true);
});

test("an adjustment with a mask changes only a part, and layers merge", async ({ page }) => {
  await openPhoto(page);
  await page.keyboard.press("m");
  await stroke(page, [0, 0], [0.5, 1]);
  await page.getByRole("button", { name: "New layer" }).click();
  await page.getByRole("menuitem", { name: "Adjustment layer" }).click();
  await page.getByRole("button", { name: "Add a mask" }).click();
  await page.keyboard.press("Control+d");
  await page.getByRole("slider", { name: "Saturation" }).fill("-100");
  const grey = async (x: number) => {
    const [r, , b] = await seen(page, x, 0.3);
    return Math.abs(r! - b!) < 4;
  };
  await expect.poll(() => grey(0.25)).toBe(true);
  expect(await grey(0.75)).toBe(false);
  await page.keyboard.press("Control+e");
  await expect(layers(page)).toHaveCount(1);
  await expect.poll(() => grey(0.25)).toBe(true);
  expect(await grey(0.75)).toBe(false);
});

test("a second picture is moved, and the whole is cropped and exported", async ({ page }) => {
  await openPhoto(page);
  await page
    .getByLabel("Choose pictures")
    .setInputFiles(await photo(page, "small.png", [200, 200]));
  await expect(layers(page)).toHaveCount(2);
  await page.getByRole("button", { name: "small", exact: true }).click();
  const x = page.getByLabel("X", { exact: true });
  await expect(x).toHaveValue("200");
  await stroke(page, [0.5, 0.5], [0.7, 0.5]);
  await expect(x).toHaveValue(/^3[12]\d$/);
  await page.keyboard.press("ArrowLeft");

  await page.keyboard.press("c");
  await page.getByRole("combobox", { name: "Shape" }).click();
  await page.getByRole("option", { name: "1:1" }).click();
  await page.getByRole("toolbar", { name: "Options of the tool" }).getByText("Crop").click();
  await expect(page.getByText("400 × 400")).toBeVisible();

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "PNG" }).click();
  await page.getByRole("radio", { name: "½" }).click();
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PNG" }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe("field.png");
  await expect(page.getByText("200 × 200", { exact: true })).toBeVisible();
});

test("a copied photo keeps its paint when the first one is deleted", async ({ page }) => {
  await openPhoto(page);
  await page.keyboard.press("b");
  await page.getByLabel("Colour", { exact: true }).fill("#e02020");
  await stroke(page, [0.3, 0.25], [0.7, 0.25]);
  await shows(page, [0.5, 0.25], [224, 32, 32]);
  await page.goto("/app");
  const card = (name: string) =>
    page.getByRole("button", { name: `Actions for ${name}`, exact: true });
  await card("field").click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(card("field copy")).toBeVisible();
  await card("field").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await page
    .getByRole("link", { name: /field copy/ })
    .first()
    .click();
  await ready(page);
  await shows(page, [0.5, 0.25], [224, 32, 32]);
});

test("words and shapes are layers that can be changed again", async ({ page }) => {
  await openPhoto(page);
  await page.keyboard.press("t");
  await stroke(page, [0.1, 0.25]);
  await page.getByLabel("Text on the picture").pressSequentially("Hello field");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Hello field", exact: true })).toBeVisible();
  await page.mouse.dblclick(...(await spot(page, 0.15, 0.25)));
  await expect(page.getByLabel("Text on the picture")).toHaveValue("Hello field");
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  await page.keyboard.press("Escape");
  await expect(layers(page)).toHaveCount(1);

  await page.keyboard.press("u");
  await page.getByLabel("Colour", { exact: true }).fill("#f2b705");
  await stroke(page, [0.6, 0.6], [0.9, 0.9]);
  await shows(page, [0.75, 0.75], [242, 183, 5]);
  await page.getByLabel("Fill colour").fill("#e02020");
  await shows(page, [0.75, 0.75], [224, 32, 32]);
  await expect(layers(page)).toHaveCount(2);
});

test("right click menus, sizes and the search for actions", async ({ page }) => {
  await openPhoto(page);
  await layers(page).first().click({ button: "right" });
  await page.getByRole("menuitem", { name: /^Rename/ }).click();
  await expect(page.getByLabel("Layer name")).toBeFocused();
  await page.keyboard.type("Meadow");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Meadow", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "600 × 400" }).click();
  const size = page.getByRole("dialog", { name: "Size" });
  await expect(size.getByLabel("Width")).toBeFocused();
  await page.keyboard.type("300");
  await expect(size.getByLabel("Height")).toHaveValue("200");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "300 × 200" })).toBeVisible();

  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("room");
  await page.keyboard.press("Enter");
  await size.getByLabel("Height").fill("400");
  await size.getByRole("button", { name: "Bottom", exact: true }).click();
  await size.getByRole("button", { name: "Change the size" }).click();
  await expect(page.getByRole("button", { name: "300 × 400" })).toBeVisible();
  // the room is above, and the picture lies at the bottom of it
  const row = async (y: number) => seen(page, 0.5, y, [300, 400]);
  await expect.poll(async () => near(await row(0.6), SKY)).toBe(true);
  expect(near(await row(0.2), SKY)).toBe(false);
});

test("a photo open in two tabs is the same in both, paint too", async ({ page, context }) => {
  await openPhoto(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(layers(other)).toHaveCount(1);
  await ready(other);
  await page.bringToFront();
  await page.keyboard.press("b");
  await stroke(page, [0.3, 0.25], [0.7, 0.25]);
  const now = await seen(page, 0.5, 0.25);
  expect(near(now, SKY)).toBe(false);
  await other.bringToFront();
  await shows(other, [0.5, 0.25], now);
});

test("a layer made while the disk is full is kept in the end", async ({ page }) => {
  const disk = await fullDisk(page);
  await openPhoto(page);
  await disk.fill();
  await page.keyboard.press("Control+j");
  await expect(layers(page)).toHaveCount(2);
  await disk.recovers();
  await expect(layers(page)).toHaveCount(2);
});
