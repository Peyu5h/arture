import { expect, type Page, test } from "@playwright/test";

const field = (page: Page) => page.getByRole("textbox", { name: /^Cell [A-Z]/ });
async function open(page: Page) {
  await page.goto(`/app/x/e2e-${crypto.randomUUID()}`);
  await expect(field(page)).toBeFocused();
}
const card = (page: Page) => page.locator("[data-note]");
const where = async (page: Page, r: number, c: number) => {
  const b = (await page.locator("canvas").boundingBox())!;
  return { x: b.x + 44 + c * 104 + 50, y: b.y + 24 + r * 24 + 12 };
};

test("a note and a link hang on a cell, show when it is chosen, and go back in one step", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.type("Rent");
  await page.keyboard.press("Enter");
  const at = await where(page, 0, 0);
  await page.mouse.click(at.x, at.y, { button: "right" });
  await page.getByRole("menuitem", { name: "Note or link" }).click();
  const words = card(page).getByLabel("Note", { exact: true });
  await expect(words).toBeFocused();
  await words.pressSequentially("Goes up in May");
  const link = card(page).getByLabel("Link");
  await link.fill("javascript:alert(1)");
  await expect(link).toHaveAttribute("aria-invalid", "true");
  await link.fill("example.com/lease");
  await link.press("Enter");
  await expect(field(page)).toBeFocused();
  await expect(card(page)).toContainText("Goes up in May");
  const to = card(page).getByRole("link", { name: "example.com/lease" });
  await expect(to).toHaveAttribute("href", "https://example.com/lease");
  await page.keyboard.press("ArrowDown");
  await expect(card(page)).toHaveCount(0);
  await page.keyboard.press("ArrowUp");
  await expect(card(page)).toBeVisible();
  // the letters of a note are one step, and the link another
  await page.keyboard.press("ControlOrMeta+z");
  await expect(to).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(card(page)).toHaveCount(0);
});

test("an address typed in a cell opens, and a note is there after a reload", async ({ page }) => {
  await open(page);
  await page.keyboard.type("mina@example.com");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+F2");
  await card(page).getByLabel("Note", { exact: true }).fill("Ask her first");
  await page.keyboard.press("Escape");
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await page.reload();
  await expect(field(page)).toBeFocused();
  await expect(card(page).getByRole("link")).toHaveAttribute("href", "mailto:mina@example.com");
  await page.keyboard.press("ArrowDown");
  await expect(card(page)).toContainText("Ask her first");
});
