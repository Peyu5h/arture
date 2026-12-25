import { expect, test } from "@playwright/test";

test("guest sign-in lands on the dashboard and can sign out", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await expect(page).toHaveURL(/\/app$/);
  const account = page.getByRole("button", { name: "Account and appearance" });
  await account.click();
  await expect(page.getByText("Guest session")).toBeVisible();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await account.click();
  await expect(page.getByRole("menuitem", { name: "Sign in to sync" })).toBeVisible();
});

test("someone who is a guest already just goes on", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await expect(page).toHaveURL(/\/app$/);
});

test("offers only the ways in that work", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue as guest" })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveCount(0);
});
