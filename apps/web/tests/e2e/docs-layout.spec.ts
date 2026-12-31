import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
async function open(page: Page) {
  await page.goto(`/app/w/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await text(page).click();
  return text(page);
}
const pick = async (page: Page, name: string) => {
  await page.keyboard.type(`/${name}`);
  await page.keyboard.press("Enter");
};

test("two columns are filled, widened and taken apart", async ({ page }) => {
  const body = await open(page);
  await pick(page, "2 col");
  await page.keyboard.type("Left side");
  const columns = body.locator("[data-column]");
  await expect(columns).toHaveCount(2);
  await columns.nth(1).click();
  await page.keyboard.type("Right side");
  await expect(columns.nth(1)).toHaveText("Right side");
  const [a, b] = [(await columns.nth(0).boundingBox())!, (await columns.nth(1).boundingBox())!];
  expect(b.x).toBeGreaterThan(a.x + a.width);

  await columns.nth(1).getByText("Right side").hover();
  await page.getByRole("button", { name: "Move or change this block" }).click();
  await page.getByRole("menuitem", { name: "Add a column" }).click();
  await expect(columns).toHaveCount(3);
  await page.keyboard.press("Backspace");
  await expect(columns).toHaveCount(2);

  await page.setViewportSize({ width: 390, height: 800 });
  const [c, d] = [(await columns.nth(0).boundingBox())!, (await columns.nth(1).boundingBox())!];
  expect(d.y).toBeGreaterThan(c.y);
});

test("an equation is written where it stands, and one in a line", async ({ page }) => {
  const body = await open(page);
  await pick(page, "equation");
  const field = page.getByRole("textbox", { name: "Formula, in LaTeX" });
  await expect(field).toBeFocused();
  await field.pressSequentially("\\frac{a}{b}");
  await expect(body.locator(".doc-equation .mfrac")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(field).toHaveCount(0);
  await page.keyboard.type("so $x^2$ grows");
  await expect(body.locator(".doc-math .katex")).toBeVisible();

  await page.waitForTimeout(600);
  await page.reload();
  await expect(body.locator(".doc-equation .mfrac")).toBeVisible();
  await body.locator(".doc-math").click();
  await expect(field).toHaveValue("x^2");
  await field.fill("x^3");
  await body.getByText("grows").click();
  await expect(body.locator(".doc-math annotation")).toHaveText("x^3");
});

test("the contents follow the headings and lead to them", async ({ page }) => {
  const body = await open(page);
  await pick(page, "table of con");
  const contents = page.getByRole("navigation", { name: "Contents of this page" });
  await expect(contents).toContainText("Headings of this page are listed here");
  await page.keyboard.type("## First part");
  await page.keyboard.press("Enter");
  await page.keyboard.type("### A detail");
  await page.keyboard.press("Enter");
  await expect(contents.getByRole("button")).toHaveText(["First part", "A detail"]);
  await contents.getByRole("button", { name: "A detail" }).click();
  await expect(body).toBeFocused();
  await page.keyboard.type("Not ");
  await expect(body.locator("h3")).toHaveText("Not A detail");
  await expect(contents.getByRole("button")).toHaveText(["First part", "Not A detail"]);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
