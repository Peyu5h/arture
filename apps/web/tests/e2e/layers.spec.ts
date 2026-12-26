import { expect } from "@playwright/test";
import { test } from "./settings-open";

test("layers collapse a group and expand it again", async ({ page }) => {
  await page.goto("/app?template=quote-card");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const layers = page.getByRole("region", { name: "Layers" });
  const rows = layers.getByRole("listitem");
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  expect(before).toBeGreaterThan(2);

  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+g");
  await expect(rows).toHaveCount(before + 1);

  await layers.getByRole("button", { name: "Collapse" }).click();
  await expect(rows).toHaveCount(1);

  await layers.getByRole("button", { name: "Expand" }).click();
  await expect(rows).toHaveCount(before + 1);
});
