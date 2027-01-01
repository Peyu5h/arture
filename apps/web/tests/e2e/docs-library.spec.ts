import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
async function open(page: Page) {
  await page.goto(`/app/w/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}

test("the library finds a file by what it is for, and fills the page with it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "All templates" }).click();
  const library = page.getByRole("dialog", { name: "Templates" });
  await expect(library.getByRole("listitem")).not.toHaveCount(0);
  await library.getByRole("button", { name: "Life and events" }).click();
  await expect(library.getByRole("button", { name: /^Meeting notes/ })).toHaveCount(0);
  await library.getByRole("button", { name: "All", exact: true }).click();
  const field = library.getByLabel("Search templates");
  await field.fill("tell my boss how the week went");
  await expect(library.getByRole("listitem").first()).toContainText("Weekly update");
  await field.fill("qqqq zzzz");
  await expect(library.getByText("Nothing fits that")).toBeVisible();
  await field.fill("what we cook tonight");
  await library.getByRole("listitem").first().getByRole("button").click();
  await expect(library).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Document title" })).not.toHaveValue("");
  await expect(text(page).locator("h2").first()).toBeVisible();
  const sheet = page.locator("main.doc-scroll");
  await expect(sheet).toHaveAttribute("data-look", "warm");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(text(page)).toHaveText("");
  await expect(sheet).not.toHaveAttribute("data-look");
});

test("the library has no accessibility failures", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.getByRole("button", { name: "All templates" }).click();
  await expect(page.getByRole("dialog").getByRole("listitem")).not.toHaveCount(0);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});

test("the agent begins from a file of the library, only while the page is empty", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const box = page.getByLabel("Message Arture");
  await box.fill("template use update");
  await box.press("Enter");
  await expect(text(page).getByRole("heading", { name: "Stuck" })).toBeVisible();
  const was = await text(page).innerText();
  await expect(page.getByText("Done.")).toBeVisible();
  await box.fill("template use recipe");
  await box.press("Enter");
  await expect(page.getByText("Done.")).toHaveCount(2);
  expect(await text(page).innerText()).toBe(was);
});

test("a page takes another style, keeps it, and gives it back with one undo", async ({ page }) => {
  await open(page);
  const sheet = page.locator("main.doc-scroll");
  await page.getByRole("textbox", { name: "Document title" }).fill("A year of bread");
  await page.getByRole("button", { name: "Page menu" }).click();
  await page.getByRole("menuitemradio", { name: "Warm" }).click();
  await expect(sheet).toHaveAttribute("data-look", "warm");
  // the page is out of reach by name while its menu is open
  await expect(page.locator(".doc-title")).toHaveCSS("font-family", /Instrument Serif/);
  await page.getByRole("menuitemradio", { name: "Report" }).click();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(sheet).toHaveAttribute("data-look", "report");
  await page.getByRole("button", { name: "Page menu" }).click();
  await page.getByRole("menuitemradio", { name: "Typed" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(sheet).toHaveAttribute("data-look", "report");
});
