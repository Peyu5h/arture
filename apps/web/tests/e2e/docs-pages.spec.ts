import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
const title = (page: Page) => page.getByRole("textbox", { name: "Document title" });
const pages = (page: Page) => page.getByRole("complementary", { name: "Pages" });
const row = (page: Page, name: string) => pages(page).getByRole("link", { name, exact: true });

async function open(page: Page, name: string) {
  await page.goto(`/app/w/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await title(page).fill(name);
  await title(page).press("Enter");
}
// a page made inside the one that is open
async function inside(page: Page, name: string) {
  const url = page.url();
  await page.keyboard.type("/page");
  await page.keyboard.press("Enter");
  await expect(page).not.toHaveURL(url);
  await expect(title(page)).toHaveValue("");
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await title(page).fill(name);
  await title(page).press("Enter");
}

test("a page goes in another one, and is found from there and from the list", async ({ page }) => {
  await open(page, "Trip");
  await inside(page, "Packing");
  await page.keyboard.type("Boots");
  const way = page.getByRole("navigation", { name: "Kept in" });
  await way.getByRole("link", { name: "Trip" }).click();
  await expect(title(page)).toHaveValue("Trip");
  const link = text(page).getByRole("link", { name: "Packing" });
  await link.click();
  await expect(text(page)).toHaveText("Boots");

  await page.getByRole("button", { name: "Pages", exact: true }).click();
  await expect(row(page, "Packing")).toHaveAttribute("aria-current", "page");
  // the name follows, here and in the text that links to it
  await title(page).fill("Bags");
  await expect(row(page, "Bags")).toBeVisible();
  await row(page, "Trip").click();
  await expect(text(page).getByRole("link", { name: "Bags" })).toBeVisible();
  await pages(page).getByRole("button", { name: "Hide the pages in Trip" }).click();
  await expect(row(page, "Bags")).toBeHidden();
});

test("pages move, and those in a deleted one stay", async ({ page }) => {
  await open(page, "Food");
  await inside(page, "Bread");
  await inside(page, "Rye");
  await page.getByRole("button", { name: "Pages", exact: true }).click();
  // out of its place, onto the heading of the list
  await row(page, "Rye").dragTo(pages(page).getByRole("heading", { name: "On this device" }));
  await expect(page.getByRole("navigation", { name: "Kept in" })).toHaveCount(0);
  await page.getByRole("button", { name: "Page menu" }).click();
  await page.getByRole("menuitem", { name: "Move to" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Bread/ })
    .click();
  await expect(page.getByRole("navigation", { name: "Kept in" })).toHaveText("Food/Bread/");

  // the text of the page above learns the name while it is open
  await row(page, "Food").click();
  await expect(text(page).getByRole("link", { name: "Bread" })).toBeVisible();
  await page.waitForTimeout(100);
  await row(page, "Bread").click();
  await page.getByRole("button", { name: "Page menu" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(title(page)).toHaveValue("Food");
  // the text keeps the name of a page that is gone, and it leads nowhere
  await expect(text(page).getByTitle("Not on this device")).toHaveText("Bread");
  await row(page, "Rye").click();
  await expect(page.getByRole("navigation", { name: "Kept in" })).toHaveText("Food/");
});

test("an at sign names a page or a day, and a pasted address becomes the page", async ({
  page,
}) => {
  await open(page, "Budget");
  const address = page.url();
  await open(page, "Plan");
  await page.keyboard.type("See @bud");
  const list = page.getByRole("listbox", { name: "Pages" });
  await expect(list.getByRole("option")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await page.keyboard.type("by [[tomor");
  await page.keyboard.press("Enter");
  await page.keyboard.type("or a@b.co");
  await expect(text(page).getByRole("link", { name: "Budget" })).toBeVisible();
  await expect(text(page)).toContainText(new RegExp(`by .*${new Date().getFullYear()}|by .*20`));
  await expect(text(page)).toContainText("or a@b.co");
  await page.keyboard.press("Enter");
  await text(page).evaluate((el, address) => {
    const data = new DataTransfer();
    data.setData("text/plain", address);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
  }, address);
  await expect(text(page).getByRole("link", { name: "Budget" })).toHaveCount(2);
});

for (const scheme of ["light", "dark"] as const)
  test(`the list of pages has no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await open(page, "Trip");
    await inside(page, "Packing");
    await page.getByRole("button", { name: "Pages", exact: true }).click();
    await row(page, "Trip").click();
    await expect(text(page).getByRole("link", { name: "Packing" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.html.slice(0, 160))])).toEqual([]);
  });

test("on a phone the list lies over the page", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await open(page, "Trip");
  await inside(page, "Packing");
  await page.getByRole("button", { name: "Pages", exact: true }).click();
  await row(page, "Trip").click();
  await expect(pages(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue("Trip");
  await context.close();
});
