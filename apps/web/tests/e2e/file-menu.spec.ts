import { expect, test } from "@playwright/test";

test("main menu renames, copies, exports and deletes a design", async ({ page }) => {
  await page.goto("/app?template=quote-card");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const first = page.url();
  const menu = page.getByRole("button", { name: "Main menu" });

  await menu.click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  const title = page.getByLabel("Design title");
  await expect(title).toBeFocused();
  await title.fill("Menu test");
  await title.press("Enter");

  await menu.click();
  await page.getByRole("menuitem", { name: "Export…" }).click();
  await expect(page.getByRole("dialog", { name: "Export" })).toBeVisible();
  await page.keyboard.press("Escape");

  await menu.click();
  await page.getByRole("menuitem", { name: "Make a copy" }).click();
  await expect(page).not.toHaveURL(first);
  await expect(page.getByLabel("Design title")).toHaveValue("Menu test copy");
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  await menu.click();
  await page.getByRole("menuitem", { name: "Delete design" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.waitForURL(/\/app$/);
  await expect(page.getByText("Menu test copy")).toHaveCount(0);
  await expect(page.getByText("Menu test", { exact: true }).first()).toBeVisible();
});
