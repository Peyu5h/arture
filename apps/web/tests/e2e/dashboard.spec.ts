import { expect, test } from "@playwright/test";

test("create from a preset, rename, and see it in recent", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app");
  await expect(page.getByText("No designs yet")).toBeVisible();

  await page.getByRole("button", { name: /Story/ }).click();
  await expect(page).toHaveURL(/\/app\/d\/[\w-]+$/);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByLabel("H")).toHaveValue("1920");

  const title = page.getByLabel("Design title");
  await title.fill("Launch story");
  await title.press("Enter");
  await page.keyboard.press("t");
  const box = (await page.getByLabel("Design canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);

  await page.getByRole("link", { name: "All designs" }).click();
  const card = page.getByRole("link", { name: /Launch story/ });
  await expect(card).toBeVisible();
  await expect(card.getByText("1080 × 1920")).toBeVisible();

  await card.hover();
  await page.getByRole("button", { name: "Delete Launch story" }).click();
  const dialog = page.getByRole("dialog", { name: 'Delete "Launch story"?' });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(card).toBeVisible();
  await card.hover();
  await page.getByRole("button", { name: "Delete Launch story" }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText('Deleted "Launch story"')).toBeVisible();
  await expect(page.getByText("No designs yet")).toBeVisible();
  expect(errors).toEqual([]);
});
