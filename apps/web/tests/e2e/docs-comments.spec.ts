import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
const margin = (page: Page) => page.getByRole("complementary", { name: "Comments" });
const noted = (page: Page) => text(page).locator(".doc-noted");
const key = "ControlOrMeta";

async function open(page: Page, first: string) {
  await page.goto(`/app/w/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await text(page).locator("p").first().click();
  await page.keyboard.type(first);
}

// the last word of the line with the caret
const pick = (page: Page) => page.keyboard.press("ControlOrMeta+Shift+ArrowLeft");

async function comment(page: Page, say: string) {
  await pick(page);
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await page.getByLabel("Add a comment").fill(say);
  await page.keyboard.press("Enter");
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a comment stays with its words, takes answers and survives a reload", async ({ page }) => {
  await open(page, "We open the hall");
  await comment(page, "Which one?");
  const card = margin(page).getByRole("article", { name: "Comment by You" });
  await expect(card).toContainText("Which one?");
  await expect(noted(page)).toHaveText("hall");
  await card.getByLabel("Reply").fill("The big one");
  await page.keyboard.press("Enter");
  await expect(card).toContainText("The big one");

  await text(page)
    .locator("p")
    .first()
    .click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  await page.keyboard.type("Today ");
  await expect(noted(page)).toHaveText("hall");
  await page.waitForTimeout(400);
  await page.reload();
  await expect(noted(page)).toHaveText("hall");
  await expect(card).toContainText("1 reply");
  await noted(page).click();
  await expect(card).toContainText("The big one");
});

test("resolving puts it away, and the list brings it back", async ({ page }) => {
  await open(page, "We open the hall");
  await comment(page, "Which one?");
  await margin(page).getByRole("button", { name: "Resolve" }).click();
  await expect(noted(page)).toHaveCount(0);
  await expect(margin(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Comments", exact: true }).click();
  const list = page.getByRole("complementary", { name: "Comments" });
  await expect(list).toContainText("Select some words");
  await list.getByRole("radio", { name: /^Resolved 1/ }).click();
  await list.getByRole("article").hover();
  await list.getByRole("button", { name: "Reopen" }).click();
  await list.getByRole("radio", { name: /^Open 1/ }).click();
  await expect(list.getByRole("article")).toContainText("Which one?");
  await list.getByRole("button", { name: "Close panel" }).click();
  await expect(noted(page)).toHaveText("hall");
});

test("undo of the text brings the marked words back", async ({ page }) => {
  await open(page, "We open the hall");
  await comment(page, "Which one?");
  await text(page).click();
  await page.keyboard.press(`${key}+a`);
  await page.keyboard.press("Backspace");
  await expect(noted(page)).toHaveCount(0);
  await expect(margin(page).getByRole("article")).toContainText("hall");
  await page.keyboard.press(`${key}+z`);
  await expect(noted(page)).toHaveText("hall");
});

test("comments go along to word", async ({ page }) => {
  await open(page, "We open the hall");
  await comment(page, "Which one?");
  await page.getByRole("button", { name: "Export" }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: "Word" }).click(),
  ]);
  const parts = unzipSync(readFileSync(await file.path()));
  expect(strFromU8(parts["word/comments.xml"]!)).toContain("Which one?");
});

test("on a phone it opens from below", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true });
  await open(page, "We open the hall");
  await pick(page);
  await page.getByRole("button", { name: "Comment", exact: true }).tap();
  await page.getByLabel("Add a comment").fill("Which one?");
  const sheet = page.getByRole("region", { name: "Comment" });
  await sheet.getByRole("button", { name: "Comment", exact: true }).tap();
  await expect(sheet).toContainText("Which one?");
  await expect(noted(page)).toHaveText("hall");
  const box = (await sheet.boundingBox())!;
  expect(box.y + box.height).toBeGreaterThan(700);
  await sheet.getByRole("button", { name: "Close comments" }).tap();
  await expect(sheet).toHaveCount(0);
  await noted(page).tap();
  await expect(sheet).toContainText("Which one?");
  await page.close();
});

for (const scheme of ["light", "dark"] as const)
  test(`comments have no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await open(page, "We open the hall");
    await comment(page, "Which one?");
    const look = async () =>
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze()
      ).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`);
    await expect(margin(page).getByRole("article")).toBeVisible();
    expect(await look()).toEqual([]);
    await page.getByRole("button", { name: /^Comments/ }).click();
    await expect(page.getByRole("complementary", { name: "Comments" })).toBeVisible();
    expect(await look()).toEqual([]);
  });
