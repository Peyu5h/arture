import { expect, type Page, test } from "@playwright/test";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
const saved = (page: Page) => expect(page.getByTitle("Saved on this device")).toBeVisible();
const address = () => `/app/w/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const rows = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<number>((resolve) => {
        const r = indexedDB.open(name);
        r.onsuccess = () => {
          const all = r.result.transaction("updates").objectStore("updates").count();
          all.onsuccess = () => {
            r.result.close();
            resolve(all.result);
          };
        };
      }),
    `arture:doc:${page.url().split("/").at(-1)}`,
  );

test("says when a change was not kept, and keeps it once there is room", async ({ page }) => {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...a) {
      if ("full" in window) throw new DOMException("no room", "QuotaExceededError");
      return add.apply(this, a);
    };
  });
  await page.goto(address());
  await saved(page);
  await text(page).locator("p").first().click();
  await page.evaluate(() => Object.assign(window, { full: true }));
  await page.keyboard.type("Kept in the end");
  const retry = page.getByRole("button", { name: "Not saved" });
  await expect(retry).toBeVisible();
  await expect(page.getByText("The browser is out of room.")).toBeVisible();
  await page.evaluate(() => Reflect.deleteProperty(window, "full"));
  await retry.click();
  await saved(page);
  await expect(page.getByText("The browser is out of room.")).toHaveCount(0);
  await page.reload();
  await expect(text(page)).toContainText("Kept in the end");
});

test("two tabs with one file show the same", async ({ page, context }) => {
  await page.goto(address());
  await saved(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await saved(other);
  await text(page).locator("p").first().click();
  await page.keyboard.type("From the first. ");
  await expect(text(other)).toContainText("From the first.");
  await text(other).locator("p").first().click();
  await other.keyboard.press("End");
  await other.keyboard.type("From the second.");
  await expect(text(page)).toContainText("From the first. From the second.");
  // one tab does not take back what was done in the other
  await page.keyboard.press("Control+z");
  await expect(text(page)).toContainText("From the second.");
  await expect(text(page)).not.toContainText("From the first.");
});

test("many changes are folded into one, and none is lost", async ({ page }) => {
  await page.goto(address());
  await saved(page);
  await text(page).locator("p").first().click();
  const words = "All of these letters. ".repeat(26).trim();
  await page.keyboard.type(words);
  await expect.poll(() => rows(page)).toBeLessThan(100);
  await page.reload();
  await expect(text(page)).toHaveText(words);
});

test("a browser that keeps nothing is told apart from an empty file", async ({ page }) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    indexedDB.open = (name: string, v?: number) => {
      if (name.startsWith("arture:doc:")) throw new DOMException("no", "InvalidStateError");
      return open.call(indexedDB, name, v);
    };
  });
  await page.goto(address());
  await expect(
    page.getByRole("alert").getByText("This document could not be opened."),
  ).toBeVisible();
  await expect(page.getByText("A private window can be the cause.")).toBeVisible();
});
