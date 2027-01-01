import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
const panel = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: new RegExp(`^${name}`) })
    .click();
const box = (page: Page) => page.getByLabel("Message Arture");

async function open(page: Page) {
  await page.goto(`/app/w/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}
async function ask(page: Page, words: string) {
  await box(page).fill(words);
  await box(page).press("Enter");
}

test("the agent writes a page in one step, reviews it and is taken back", async ({ page }) => {
  await open(page);
  await panel(page, "Ask Arture");
  await ask(page, "Opening the hall");
  await expect(text(page).getByRole("cell", { name: "Doors open" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("textbox", { name: "Document title" })).toHaveValue(
    "Opening the hall",
  );
  await expect(page.getByText("Done.")).toBeVisible();
  await ask(page, "Review it");
  await expect(text(page).locator(".doc-noted")).toHaveText("hall");
  await panel(page, "Comments");
  await expect(page.getByRole("complementary", { name: "Comments" })).toContainText("Which hall?");
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect(text(page)).toHaveText("");
});

test("a block goes in from the side, and the outline leads to it", async ({ page }) => {
  await open(page);
  await text(page).click();
  await page.keyboard.type("We open the hall");
  await panel(page, "Blocks");
  await page.getByRole("button", { name: /^Heading 2/ }).click();
  await expect(text(page)).toBeFocused();
  await page.keyboard.type("Before");
  await expect(text(page).locator("p").first()).toHaveText("We open the hall");
  await expect(text(page).getByRole("heading", { name: "Before" })).toBeVisible();
  await panel(page, "Outline");
  await expect(
    page.getByRole("complementary", { name: "Outline" }).getByRole("button", { name: "Before" }),
  ).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search actions").fill("full width");
  await page.keyboard.press("Enter");
  await expect(page.locator(".doc-scroll")).toHaveAttribute("data-wide", "true");
});

for (const scheme of ["light", "dark"] as const)
  test(`the panels have no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await open(page);
    await text(page).click();
    await page.keyboard.type("## Plan");
    for (const name of ["Ask Arture", "Outline", "Blocks", "Comments"]) {
      await panel(page, name);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.map((v) => `${name} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    }
  });

test("the agent presses a button of the editor, on the block it names", async ({ page }) => {
  await open(page);
  await text(page).click();
  await page.keyboard.type("The hall opens at nine");
  await panel(page, "Ask Arture");
  await ask(page, "do turn-h2 on 1");
  await expect(text(page).getByRole("heading", { level: 2 })).toHaveText("The hall opens at nine");
  await ask(page, "do bold on 1");
  await expect(text(page).locator("h2 strong")).toHaveText("The hall opens at nine");
});
