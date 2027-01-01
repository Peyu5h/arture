import { expect, type Page, test } from "@playwright/test";

async function open(page: Page) {
  await page.goto(`/app/f/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}

test("a form is found by what it is for, and can be filled in at once", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Forms and contracts" }).click();
  const library = page.getByRole("dialog", { name: "Templates" });
  await library.getByLabel("Search templates").fill("a friend owes me money");
  await expect(library.getByRole("listitem").first()).toContainText("Money lent to a friend");
  await library.getByRole("listitem").first().getByRole("button").click();
  const lends = page.getByRole("textbox", { name: "Lends" });
  await lends.fill("Ines");
  await page.getByRole("radio", { name: /None/ }).first().check();
  await expect(page.getByLabel("PDF title")).toHaveValue("Money lent");
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await page.reload();
  await expect(lends).toHaveValue("Ines");
});

test("the agent begins from a form", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const box = page.getByLabel("Message Arture");
  await box.fill("template use contract");
  await box.press("Enter");
  await expect(page.getByText("Done.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Client", exact: true })).toBeVisible();
});
