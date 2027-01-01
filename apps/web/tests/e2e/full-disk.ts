import { expect, type Page } from "@playwright/test";

// the browser takes nothing more once fill() is called, until there is room again. before goto
export async function fullDisk(page: Page) {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...a) {
      if ("full" in window) throw new DOMException("no room", "QuotaExceededError");
      return add.apply(this, a);
    };
  });
  return {
    fill: () => page.evaluate(() => void Object.assign(window, { full: true })),
    // what was made meanwhile is said to be at risk, and is kept as soon as it can be
    async recovers() {
      const retry = page.getByRole("button", { name: "Not saved" });
      await expect(retry).toBeVisible();
      await expect(page.getByText("The browser is out of room.")).toBeVisible();
      await page.evaluate(() => void Reflect.deleteProperty(window, "full"));
      await retry.click();
      await expect(page.getByTitle("Saved on this device")).toBeVisible();
      await expect(page.getByText("The browser is out of room.")).toHaveCount(0);
      await page.reload();
    },
  };
}
