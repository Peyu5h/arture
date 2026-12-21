import { expect, type Page, test } from "@playwright/test";

const changesIn = (page: Page, selector: string) =>
  page.evaluate(async (s) => {
    let n = 0;
    const mo = new MutationObserver((ms) => {
      n += ms.length;
    });
    mo.observe(document.querySelector(s)!, { subtree: true, attributes: true, childList: true });
    await new Promise((r) => setTimeout(r, 1500));
    mo.disconnect();
    return n;
  }, selector);

// a scene that animates off screen drains phones; on screen it must still play
test("scenes off screen stay still and play once scrolled to", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(1500);
  expect(await changesIn(page, "#agents")).toBe(0);
  await page.locator("#agents [role=img]").scrollIntoViewIfNeeded();
  expect(await changesIn(page, "#agents")).toBeGreaterThan(0);
});
