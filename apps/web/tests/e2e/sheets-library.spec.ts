import { expect, type Page, test } from "@playwright/test";

const tabs = (page: Page) => page.getByRole("tab");
async function open(page: Page) {
  await page.goto(`/app/x/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}

test("a ready sheet is found by what it is for, and comes beside the others", async ({ page }) => {
  await open(page);
  const pick = async (words: string, name: string) => {
    await page.getByRole("button", { name: "All sheets" }).click();
    await page.getByRole("menuitem", { name: "From a template" }).click();
    const library = page.getByRole("dialog", { name: "Templates" });
    await library.getByLabel("Search templates").fill(words);
    await expect(library.getByRole("listitem").first()).toContainText(name);
    await library.getByRole("listitem").first().getByRole("button").click();
    await expect(library).toHaveCount(0);
  };
  await pick("who has to clean the bathroom", "Chores");
  // the empty sheet made room, one that holds something stays
  await expect(tabs(page)).toHaveText(["Chores"]);
  await pick("when will my loan be paid back", "Loan");
  await expect(tabs(page)).toHaveText(["Chores", "Loan"]);
  await expect(tabs(page).last()).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(tabs(page)).toHaveText(["Chores"]);
});

test("the agent begins from a ready sheet", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const box = page.getByLabel("Message Arture");
  await box.fill("template use stock");
  await box.press("Enter");
  await expect(tabs(page)).toHaveText(["Stock"]);
  await expect(page.getByText("Done.")).toBeVisible();
});
