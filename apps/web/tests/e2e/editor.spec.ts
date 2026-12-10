import { expect, test } from "@playwright/test";

test("draw a rectangle, edit it, undo, and keep it after reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/app/d/e2e-${Date.now()}`);
  const canvas = page.getByLabel("Design canvas");
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();

  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.keyboard.press("r");
  await page.mouse.move(cx - 60, cy - 40);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy + 40, { steps: 4 });
  await page.mouse.up();

  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByRole("heading", { name: "Rect" })).toBeVisible();
  const w = inspector.getByLabel("W");
  await w.fill("300");
  await w.press("Enter");
  await expect(w).toHaveValue("300");

  await canvas.focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(w).not.toHaveValue("300");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(w).toHaveValue("300");

  await page.reload();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("insert panel searches and adds an icon", async ({ page }) => {
  await page.goto(`/app/d/e2e-insert-${Date.now()}`);
  await page.getByRole("button", { name: "Icons" }).click();
  await page.getByLabel("Search icons").fill("coffee");
  await page
    .getByRole("button", { name: /^Add coffee/ })
    .first()
    .click();
  await expect(
    page.getByRole("complementary", { name: "Inspector" }).getByRole("heading", { name: /coffee/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Stickers" }).click();
  await page.getByLabel("Search stickers").fill("party");
  await expect(page.getByRole("button", { name: "balloon", exact: true })).toBeVisible();
});
