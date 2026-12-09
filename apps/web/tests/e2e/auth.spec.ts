import { expect, test } from "@playwright/test";

test("guest sign-in lands on the dashboard and can sign out", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText("Guest", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in to sync" })).toBeVisible();
});

test("magic link request shows the sent state", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("e2e@example.com");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("Check your inbox")).toBeVisible();
});
