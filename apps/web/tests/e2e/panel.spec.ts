import { expect, type Page, test } from "@playwright/test";

async function open(page: Page, template: string) {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.goto(`/app?template=${template}`);
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const panel = page.getByLabel("Inspector");
  const layers = panel.getByRole("region", { name: "Layers" });
  const pick = (name: string, more = false) =>
    layers.getByRole("button", { name, exact: true }).click({ modifiers: more ? ["Shift"] : [] });
  return { panel, layers, pick };
}

test("the panel offers what fits the selection", async ({ page }) => {
  const { panel, pick } = await open(page, "satyanarayan-puja");
  await pick("Picture");
  await expect(panel.getByRole("button", { name: "Remove background" })).toBeVisible();
  for (const name of ["Exposure", "Contrast", "Corners", "Opacity"])
    await expect(panel.getByRole("slider", { name })).toBeVisible();
  await expect(panel.getByRole("slider", { name: "Line height" })).toHaveCount(0);

  await pick("Title");
  await expect(panel.getByRole("slider", { name: "Line height" })).toBeVisible();
  await expect(panel.getByRole("slider", { name: "Exposure" })).toHaveCount(0);
  // what is needed now and then waits behind one row, and stays once it was opened
  await expect(panel.getByLabel("Text content")).toHaveCount(0);
  await panel.getByRole("button", { name: "More" }).click();
  await expect(panel.getByLabel("Text content")).toHaveValue("श्री सत्यनारायण पूजा");
  await pick("Address");
  await expect(panel.getByLabel("Text content")).toBeVisible();

  await pick("Title", true);
  await expect(panel.getByRole("heading", { name: "2 layers" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Space down" })).toBeDisabled();
  await panel.getByRole("button", { name: "Group", exact: true }).click();
  await expect(panel.getByRole("heading", { name: "Group" })).toBeVisible();
});

test("one drag of a slider is one step back", async ({ page }) => {
  const { panel, pick } = await open(page, "satyanarayan-puja");
  await pick("Picture");
  const opacity = panel.getByRole("slider", { name: "Opacity" });
  const b = (await opacity.boundingBox())!;
  const undo = page.getByRole("button", { name: "Undo" }).first();
  await expect(undo).toBeDisabled();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  // the canvas shows it before it is a change
  await expect(undo).toBeDisabled();
  await page.mouse.up();
  await expect(opacity).not.toHaveValue("100");
  await undo.click();
  await expect(opacity).toHaveValue("100");
  await expect(undo).toBeDisabled();
});

test("drawings start closed, and the layers keep the height they were given", async ({ page }) => {
  const { panel, layers } = await open(page, "satyanarayan-puja");
  const arch = layers.getByRole("listitem").filter({ hasText: "Arch" });
  await expect(arch.getByRole("button", { name: "Expand" })).toBeVisible();
  const divider = panel.getByRole("separator", { name: "Height of the layers" });
  const before = (await layers.boundingBox())!.height;
  const d = (await divider.boundingBox())!;
  await page.mouse.move(d.x + 90, d.y);
  await page.mouse.down();
  await page.mouse.move(d.x + 90, d.y - 120, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await layers.boundingBox())!.height).toBeGreaterThan(before + 90);
  await divider.press("ArrowDown");
  const share = await divider.getAttribute("aria-valuenow");
  await page.reload();
  await expect(divider).toHaveAttribute("aria-valuenow", share!);
});

test("corners and crop are at hand on the canvas", async ({ page }) => {
  const { pick, panel } = await open(page, "satyanarayan-puja");
  await pick("Picture");
  const bar = page.getByRole("toolbar", { name: "Selection" });
  await bar.getByRole("button", { name: "Corners" }).click();
  await page.getByRole("dialog").getByRole("slider", { name: "Corners" }).fill("60");
  await expect(panel.getByRole("slider", { name: "Corners" })).toHaveValue("60");
  await page.keyboard.press("Escape");
  await bar.getByRole("button", { name: "Crop" }).click();
  await panel.getByRole("button", { name: "More" }).click();
  await expect(panel.getByRole("slider", { name: "Crop focus" })).toBeVisible();
});

test("a drawn shape is rounded from the bar over it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.goto(`/app/d/e2e-round-${Date.now()}`);
  await expect(page.getByText("Empty page.")).toBeVisible();
  const c = (await page.getByLabel("Design canvas").boundingBox())!;
  await page.keyboard.press("r");
  await page.mouse.move(c.x + 250, c.y + 260);
  await page.mouse.down();
  await page.mouse.move(c.x + 520, c.y + 450, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByLabel("Inspector").getByRole("heading").first()).toHaveText("Rectangle");
  await page
    .getByRole("toolbar", { name: "Selection" })
    .getByRole("button", { name: "Corners" })
    .click();
  const corners = page.getByRole("dialog").getByRole("slider", { name: "Corners" });
  await corners.press("ArrowRight");
  await expect(corners).toHaveValue("1");
});

test("an empty page says how to begin", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.goto(`/app/d/e2e-quiet-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Add a photo" }).click();
  await expect(page.getByLabel("Search photos")).toBeVisible();
  await page.getByRole("button", { name: "Write a headline" }).click();
  await expect(page.getByLabel("Edit text")).toBeFocused();
  await page.keyboard.type("Harbour lights");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Empty page")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Layers" }).getByRole("button", { name: "Heading" }),
  ).toBeVisible();
});

test("on a phone a tap on the page keeps the options in view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app?template=satyanarayan-puja");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeAttached();
  await page.getByRole("button", { name: "Settings" }).click();
  const panel = page.getByLabel("Inspector");
  await expect(panel.getByRole("heading", { name: "Page" })).toBeVisible();
  const c = (await page.getByLabel("Design canvas").boundingBox())!;
  await page.mouse.click(c.x + c.width / 2, c.y + 130);
  await expect(panel.getByRole("heading", { name: "Picture" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Remove background" })).toBeInViewport();
});
