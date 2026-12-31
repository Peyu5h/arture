import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a version is saved, named and brought back, and undo goes forward again", async ({
  page,
}) => {
  await page.goto(`/app/w/e2e-${crypto.randomUUID()}`);
  const text = page.getByRole("textbox", { name: "Document text" });
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await text.click();
  await page.keyboard.type("The first draft.");
  await page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: "History" })
    .click();
  const side = page.getByRole("complementary", { name: "History" });
  await side.getByRole("button", { name: "Save this version" }).click();
  await side.getByRole("textbox", { name: "Name of this version" }).fill("Sent to Ana");
  await page.keyboard.press("Enter");
  await expect(side.getByText("Sent to Ana")).toBeVisible();
  // saved before the page was drawn for the first time, it gets its picture a moment later
  await expect(side.locator("img")).toBeVisible();

  await text.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("All different.");
  await side.getByText("Sent to Ana").hover();
  await side.getByRole("button", { name: "Restore Sent to Ana" }).click();
  await expect(text).toHaveText("The first draft.");
  // what it was a moment ago is a version now
  await expect(side.getByRole("button", { name: /^Restore/ })).toHaveCount(2);
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(text).toHaveText("All different.");

  await page.reload();
  await expect(text).toHaveText("All different.");
  await page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: "History" })
    .click();
  await expect(side.getByText("Sent to Ana")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
